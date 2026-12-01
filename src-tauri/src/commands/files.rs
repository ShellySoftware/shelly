use futures_util::StreamExt;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;
use std::time::Duration;
use tauri::{AppHandle, WebviewWindow};
use tauri_plugin_dialog::DialogExt;
use tokio::io::AsyncWriteExt;

use crate::application::session;
use crate::backend::api::{self, ApiError};

const CONNECT_TIMEOUT: Duration = Duration::from_secs(15);
const SILENCE_TIMEOUT: Duration = Duration::from_secs(120);
const STAGED_PREFIX: &str = "shelly-upload-";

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

async fn send_file(app: &AppHandle, volume: &str, path: &str, name: &str, source: &Path) -> Result<(), ApiError> {
    let origin = api::origin(app)?;
    let token = session::token(app).ok_or_else(|| ApiError::new(401, "unauthorized"))?;
    let opened = tokio::fs::File::open(source).await.map_err(|_| ApiError::new(0, "storage"))?;
    let size = opened.metadata().await.map(|metadata| metadata.len()).unwrap_or(0);
    let url = address(&origin, "/files/upload", &[("volume", volume), ("path", path), ("name", name)])?;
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
        return Err(failure(app, response).await);
    }
    Ok(())
}

fn staged(upload: &str) -> Result<PathBuf, ApiError> {
    if upload.len() < 16 || upload.len() > 64 || !upload.chars().all(|char| char.is_ascii_alphanumeric()) {
        return Err(ApiError::new(0, "invalid-input"));
    }
    Ok(std::env::temp_dir().join(format!("{STAGED_PREFIX}{upload}")))
}

#[tauri::command]
pub async fn files_upload(app: AppHandle, volume: String, path: String, files: Vec<String>) -> Result<u32, ApiError> {
    let mut uploaded = 0;
    for file in files {
        let source = PathBuf::from(&file);
        let name = source.file_name().map(|name| name.to_string_lossy().into_owned()).ok_or_else(|| ApiError::new(0, "invalid-input"))?;
        send_file(&app, &volume, &path, &name, &source).await?;
        uploaded += 1;
    }
    Ok(uploaded)
}

#[tauri::command]
pub async fn files_upload_chunk(request: tauri::ipc::Request<'_>) -> Result<(), ApiError> {
    let upload = request.headers().get("x-upload").and_then(|value| value.to_str().ok()).ok_or_else(|| ApiError::new(0, "invalid-input"))?.to_string();
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err(ApiError::new(0, "invalid-input"));
    };
    let bytes = bytes.clone();
    let target = staged(&upload)?;
    let mut file = tokio::fs::OpenOptions::new().create(true).append(true).open(&target).await.map_err(|_| ApiError::new(0, "storage"))?;
    file.write_all(&bytes).await.map_err(|_| ApiError::new(0, "storage"))?;
    Ok(())
}

#[tauri::command]
pub async fn files_upload_staged(app: AppHandle, volume: String, path: String, name: String, upload: String) -> Result<(), ApiError> {
    let source = staged(&upload)?;
    if !source.exists() {
        tokio::fs::File::create(&source).await.map_err(|_| ApiError::new(0, "storage"))?;
    }
    let result = send_file(&app, &volume, &path, &name, &source).await;
    let _ = tokio::fs::remove_file(&source).await;
    result
}

#[tauri::command]
pub async fn files_upload_discard(upload: String) {
    if let Ok(target) = staged(&upload) {
        let _ = tokio::fs::remove_file(target).await;
    }
}

#[tauri::command]
pub async fn files_download(app: AppHandle, window: WebviewWindow, volume: String, path: String, title: String) -> Result<bool, ApiError> {
    let name = path.rsplit('/').next().unwrap_or("file").to_string();
    let Some(target) = window.dialog().file().set_parent(&window).set_title(title).set_file_name(&name).blocking_save_file() else {
        return Ok(false);
    };
    let target = target.into_path().map_err(|_| ApiError::new(0, "storage"))?;
    fetch_to(&app, &volume, &path, &target).await?;
    Ok(true)
}

fn free_target(folder: &Path, name: &str) -> PathBuf {
    let first = folder.join(name);
    if !first.exists() {
        return first;
    }
    let (stem, extension) = match name.rsplit_once('.') {
        Some((stem, extension)) if !stem.is_empty() => (stem.to_string(), format!(".{extension}")),
        _ => (name.to_string(), String::new())
    };
    (2..10_000).map(|index| folder.join(format!("{stem} ({index}){extension}"))).find(|candidate| !candidate.exists()).unwrap_or(first)
}

#[tauri::command]
pub async fn files_download_many(app: AppHandle, window: WebviewWindow, volume: String, paths: Vec<String>, title: String) -> Result<Option<u32>, ApiError> {
    let Some(folder) = window.dialog().file().set_parent(&window).set_title(title).blocking_pick_folder() else {
        return Ok(None);
    };
    let folder = folder.into_path().map_err(|_| ApiError::new(0, "storage"))?;
    let mut saved = 0;
    for path in paths {
        let name = path.rsplit('/').next().unwrap_or("file").to_string();
        fetch_to(&app, &volume, &path, &free_target(&folder, &name)).await?;
        saved += 1;
    }
    Ok(Some(saved))
}

async fn fetch_to(app: &AppHandle, volume: &str, path: &str, target: &Path) -> Result<(), ApiError> {
    let origin = api::origin(app)?;
    let token = session::token(app).ok_or_else(|| ApiError::new(401, "unauthorized"))?;
    let url = address(&origin, "/files/content", &[("volume", volume), ("path", path)])?;
    let response = transfer_client().get(url).bearer_auth(&token).send().await.map_err(|_| ApiError::network())?;
    if !response.status().is_success() {
        return Err(failure(app, response).await);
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
    tokio::fs::rename(&partial, target).await.map_err(|_| ApiError::new(0, "storage"))?;
    Ok(())
}

#[tauri::command]
pub fn files_preview_open(app: AppHandle, volume: String, path: String) -> Result<String, ApiError> {
    crate::backend::previews::open(&app, &volume, &path)
}

#[tauri::command]
pub fn files_preview_close(app: AppHandle, url: String) {
    crate::backend::previews::close(&app, &url);
}