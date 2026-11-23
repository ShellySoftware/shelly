use futures_util::StreamExt;
use std::path::PathBuf;
use std::sync::OnceLock;
use std::time::Duration;
use tauri::{AppHandle, WebviewWindow};
use tauri_plugin_dialog::DialogExt;
use tokio::io::AsyncWriteExt;

use crate::application::session;
use crate::backend::api::{self, ApiError};

const CONNECT_TIMEOUT: Duration = Duration::from_secs(15);
const SILENCE_TIMEOUT: Duration = Duration::from_secs(120);

fn transfer_client() -> &'static reqwest::Client {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    CLIENT.get_or_init(|| {
        reqwest::Client::builder()
            .connect_timeout(CONNECT_TIMEOUT)
            .read_timeout(SILENCE_TIMEOUT)
            .user_agent(concat!("Shelly/", env!("CARGO_PKG_VERSION")))
            .build()
            .unwrap_or_default()
    })
}

fn address(origin: &str, path: &str, pairs: &[(&str, &str)]) -> Result<reqwest::Url, ApiError> {
    reqwest::Url::parse_with_params(&format!("{origin}/api{path}"), pairs).map_err(|_| ApiError::new(0, "invalid-address"))
}

async fn failure(app: &AppHandle, response: reqwest::Response) -> ApiError {
    let status = response.status().as_u16();
    if status == 401 {
        session::end(app, "unauthorized");
    }
    let code = response.json::<serde_json::Value>().await.ok().and_then(|value| value.get("code").and_then(|code| code.as_str()).map(str::to_string));
    ApiError::new(status, code.as_deref().unwrap_or("unknown"))
}

#[tauri::command]
pub async fn files_upload(app: AppHandle, volume: String, path: String, files: Vec<String>) -> Result<u32, ApiError> {
    let origin = api::origin(&app)?;
    let token = session::token(&app).ok_or_else(|| ApiError::new(401, "unauthorized"))?;
    let mut uploaded = 0;
    for file in files {
        let source = PathBuf::from(&file);
        let name = source.file_name().map(|name| name.to_string_lossy().into_owned()).ok_or_else(|| ApiError::new(0, "invalid-input"))?;
        let opened = tokio::fs::File::open(&source).await.map_err(|_| ApiError::new(0, "storage"))?;
        let size = opened.metadata().await.map(|metadata| metadata.len()).unwrap_or(0);
        let url = address(&origin, "/files/upload", &[("volume", &volume), ("path", &path), ("name", &name)])?;
        let response = transfer_client()
            .post(url)
            .bearer_auth(&token)
            .header(reqwest::header::CONTENT_TYPE, "application/octet-stream")
            .header(reqwest::header::CONTENT_LENGTH, size)
            .body(reqwest::Body::from(opened))
            .send()
            .await
            .map_err(|_| ApiError::network())?;
        if !response.status().is_success() {
            return Err(failure(&app, response).await);
        }
        uploaded += 1;
    }
    Ok(uploaded)
}

#[tauri::command]
pub async fn files_download(app: AppHandle, window: WebviewWindow, volume: String, path: String, title: String) -> Result<bool, ApiError> {
    let name = path.rsplit('/').next().unwrap_or("file").to_string();
    let Some(target) = window.dialog().file().set_parent(&window).set_title(title).set_file_name(&name).blocking_save_file() else {
        return Ok(false);
    };
    let target = target.into_path().map_err(|_| ApiError::new(0, "storage"))?;
    let origin = api::origin(&app)?;
    let token = session::token(&app).ok_or_else(|| ApiError::new(401, "unauthorized"))?;
    let url = address(&origin, "/files/content", &[("volume", &volume), ("path", &path)])?;
    let response = transfer_client().get(url).bearer_auth(&token).send().await.map_err(|_| ApiError::network())?;
    if !response.status().is_success() {
        return Err(failure(&app, response).await);
    }
    let partial = target.with_extension(format!("{}.part", target.extension().and_then(|extension| extension.to_str()).unwrap_or("download")));
    let mut output = tokio::fs::File::create(&partial).await.map_err(|_| ApiError::new(0, "storage"))?;
    let mut stream = response.bytes_stream();
    while let Some(chunk) = stream.next().await {
        let written = match chunk {
            Ok(bytes) => output.write_all(&bytes).await.map_err(|_| ApiError::new(0, "storage")),
            Err(_) => Err(ApiError::network())
        };
        if let Err(error) = written {
            drop(output);
            let _ = tokio::fs::remove_file(&partial).await;
            return Err(error);
        }
    }
    output.flush().await.map_err(|_| ApiError::new(0, "storage"))?;
    drop(output);
    tokio::fs::rename(&partial, &target).await.map_err(|_| ApiError::new(0, "storage"))?;
    Ok(true)
}

#[tauri::command]
pub fn files_preview_open(app: AppHandle, volume: String, path: String) -> Result<String, ApiError> {
    crate::backend::previews::open(&app, &volume, &path)
}

#[tauri::command]
pub fn files_preview_close(app: AppHandle, url: String) {
    crate::backend::previews::close(&app, &url);
}