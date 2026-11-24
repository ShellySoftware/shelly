use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use futures_util::StreamExt;
use serde_json::{json, Value};
use std::sync::OnceLock;
use std::time::Duration;
use tauri::{AppHandle, Emitter, WebviewWindow};
use tauri_plugin_dialog::DialogExt;
use tokio::io::{AsyncReadExt, AsyncWriteExt};

use crate::application::session;
use crate::backend::api::{self, ApiError};

const PROGRESS_EVENT: &str = "backup:progress";
const CHUNK_BYTES: usize = 256 * 1024;
const PROGRESS_STEP_BYTES: u64 = 4 * 1024 * 1024;

fn backup_client() -> &'static reqwest::Client {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    CLIENT.get_or_init(|| {
        reqwest::Client::builder()
            .connect_timeout(Duration::from_secs(15))
            .user_agent(concat!("Shelly/", env!("CARGO_PKG_VERSION")))
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .unwrap_or_default()
    })
}

async fn failure(app: &AppHandle, response: reqwest::Response) -> ApiError {
    let status = response.status().as_u16();
    let value = response.json::<Value>().await.unwrap_or(Value::Null);
    let mut details = value.as_object().cloned().unwrap_or_default();
    let code = details.remove("code").and_then(|code| code.as_str().map(str::to_string)).unwrap_or_else(|| "server-unavailable".to_string());
    let error = ApiError { status, code, details };
    if error.is_unauthorized() {
        session::end(app, "unauthorized");
    }
    error
}

fn progress(app: &AppHandle, bytes: u64, reported: &mut u64) {
    if bytes >= *reported + PROGRESS_STEP_BYTES {
        *reported = bytes;
        let _ = app.emit(PROGRESS_EVENT, bytes);
    }
}

#[tauri::command]
pub async fn backup_save(app: AppHandle, window: WebviewWindow, title: String, file_name: String, password: String, code: String, archive_password: String, include_volumes: bool) -> Result<bool, ApiError> {
    let Some(target) = window.dialog().file().set_parent(&window).set_title(title).set_file_name(&file_name).add_filter("Shelly", &["shelly"]).blocking_save_file() else {
        return Ok(false);
    };
    let target = target.into_path().map_err(|_| ApiError::new(0, "storage"))?;
    let origin = api::origin(&app)?;
    let token = session::token(&app).ok_or_else(|| ApiError::new(401, "unauthorized"))?;
    let body = json!({ "password": password, "code": code, "archivePassword": archive_password, "includeVolumes": include_volumes });
    let response = backup_client().post(format!("{origin}/api/backup")).bearer_auth(&token).json(&body).send().await.map_err(|_| ApiError::network())?;
    if !response.status().is_success() {
        return Err(failure(&app, response).await);
    }
    receive(&app, response, &target).await?;
    Ok(true)
}

async fn receive(app: &AppHandle, response: reqwest::Response, target: &std::path::Path) -> Result<(), ApiError> {
    let partial = target.with_extension("shelly.part");
    let mut output = tokio::fs::File::create(&partial).await.map_err(|_| ApiError::new(0, "storage"))?;
    let mut stream = response.bytes_stream();
    let mut bytes = 0u64;
    let mut reported = 0u64;
    while let Some(chunk) = stream.next().await {
        let written = match chunk {
            Ok(data) => {
                bytes += data.len() as u64;
                output.write_all(&data).await.map_err(|_| ApiError::new(0, "storage"))
            }
            Err(_) => Err(ApiError::new(0, "backup-interrupted"))
        };
        if let Err(error) = written {
            drop(output);
            let _ = tokio::fs::remove_file(&partial).await;
            return Err(error);
        }
        progress(app, bytes, &mut reported);
    }
    output.flush().await.map_err(|_| ApiError::new(0, "storage"))?;
    drop(output);
    tokio::fs::rename(&partial, target).await.map_err(|_| ApiError::new(0, "storage"))
}

#[tauri::command]
pub async fn backup_download(app: AppHandle, window: WebviewWindow, title: String, name: String) -> Result<bool, ApiError> {
    if !name.starts_with("shelly-") || !name.ends_with(".shelly") || !name.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '.') {
        return Err(ApiError::new(400, "invalid-input"));
    }
    let Some(target) = window.dialog().file().set_parent(&window).set_title(title).set_file_name(&name).add_filter("Shelly", &["shelly"]).blocking_save_file() else {
        return Ok(false);
    };
    let target = target.into_path().map_err(|_| ApiError::new(0, "storage"))?;
    let origin = api::origin(&app)?;
    let token = session::token(&app).ok_or_else(|| ApiError::new(401, "unauthorized"))?;
    let response = backup_client().get(format!("{origin}/api/backup/copies/{name}")).bearer_auth(&token).send().await.map_err(|_| ApiError::network())?;
    if !response.status().is_success() {
        return Err(failure(&app, response).await);
    }
    receive(&app, response, &target).await?;
    Ok(true)
}

#[tauri::command]
pub async fn backup_restore(app: AppHandle, window: WebviewWindow, title: String, setup_key: String, password: String) -> Result<Value, ApiError> {
    let Some(source) = window.dialog().file().set_parent(&window).set_title(title).add_filter("Shelly", &["shelly"]).blocking_pick_file() else {
        return Ok(Value::Null);
    };
    let source = source.into_path().map_err(|_| ApiError::new(0, "storage"))?;
    let origin = api::origin(&app)?;
    let check = backup_client()
        .post(format!("{origin}/api/backup/restore/check"))
        .header("x-setup-key", setup_key.trim())
        .send()
        .await
        .map_err(|_| ApiError::network())?;
    if !check.status().is_success() {
        return Err(failure(&app, check).await);
    }
    let file = tokio::fs::File::open(&source).await.map_err(|_| ApiError::new(0, "storage"))?;
    let size = file.metadata().await.map(|metadata| metadata.len()).unwrap_or(0);
    let progress_app = app.clone();
    let stream = futures_util::stream::unfold((file, 0u64, 0u64), move |(mut file, sent, mut reported)| {
        let app = progress_app.clone();
        async move {
            let mut buffer = vec![0u8; CHUNK_BYTES];
            match file.read(&mut buffer).await {
                Ok(0) => None,
                Ok(read) => {
                    buffer.truncate(read);
                    let total = sent + read as u64;
                    progress(&app, total, &mut reported);
                    Some((Ok::<Vec<u8>, std::io::Error>(buffer), (file, total, reported)))
                }
                Err(error) => Some((Err(error), (file, sent, reported)))
            }
        }
    });
    let response = backup_client()
        .post(format!("{origin}/api/backup/restore"))
        .header("x-setup-key", setup_key.trim())
        .header("x-backup-password", URL_SAFE_NO_PAD.encode(password.as_bytes()))
        .header(reqwest::header::CONTENT_TYPE, "application/octet-stream")
        .header(reqwest::header::CONTENT_LENGTH, size)
        .body(reqwest::Body::wrap_stream(stream))
        .send()
        .await
        .map_err(|_| ApiError::network())?;
    if !response.status().is_success() {
        return Err(failure(&app, response).await);
    }
    Ok(response.json::<Value>().await.unwrap_or(Value::Null))
}