use std::fs;
use std::path::Path;

use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use serde::Serialize;
use tauri::WebviewWindow;
use tauri_plugin_dialog::DialogExt;

use crate::backend::api::ApiError;

const IMAGE_EXTENSIONS: [&str; 6] = ["png", "svg", "ico", "jpg", "jpeg", "webp"];
const MAX_TEXT_BYTES: usize = 64 * 1024;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PickedFile {
    path: String,
    name: String,
    size_bytes: u64
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PickedImage {
    name: String,
    size_bytes: u64,
    data_url: Option<String>
}

fn file_name(path: &Path) -> String {
    path.file_name().map(|name| name.to_string_lossy().into_owned()).unwrap_or_default()
}

fn image_type(path: &Path) -> Option<&'static str> {
    match path.extension()?.to_str()?.to_ascii_lowercase().as_str() {
        "png" => Some("image/png"),
        "svg" => Some("image/svg+xml"),
        "ico" => Some("image/x-icon"),
        "jpg" | "jpeg" => Some("image/jpeg"),
        "webp" => Some("image/webp"),
        _ => None
    }
}

#[tauri::command]
pub async fn dialog_pick_files(window: WebviewWindow, title: String) -> Result<Vec<PickedFile>, ApiError> {
    let picked = window.dialog().file().set_parent(&window).set_title(title).blocking_pick_files().unwrap_or_default();
    Ok(picked
        .into_iter()
        .filter_map(|file| {
            let path = file.into_path().ok()?;
            let metadata = fs::metadata(&path).ok()?;
            metadata.is_file().then(|| PickedFile { name: file_name(&path), path: path.to_string_lossy().into_owned(), size_bytes: metadata.len() })
        })
        .collect())
}

#[tauri::command]
pub async fn dialog_save_text(window: WebviewWindow, title: String, file_name: String, content: String) -> Result<bool, ApiError> {
    if content.len() > MAX_TEXT_BYTES {
        return Err(ApiError::new(0, "invalid-input"));
    }
    let picked = window.dialog().file().set_parent(&window).set_title(title).set_file_name(file_name).add_filter("Text", &["txt"]).blocking_save_file();
    let Some(path) = picked.and_then(|file| file.into_path().ok()) else { return Ok(false) };
    fs::write(&path, content).map_err(|_| ApiError::new(0, "storage"))?;
    Ok(true)
}

#[tauri::command]
pub async fn dialog_pick_image(window: WebviewWindow, title: String, filter_name: String, max_bytes: u64) -> Result<Option<PickedImage>, ApiError> {
    let picked = window.dialog().file().set_parent(&window).set_title(title).add_filter(filter_name, &IMAGE_EXTENSIONS).blocking_pick_file();
    let Some(path) = picked.and_then(|file| file.into_path().ok()) else { return Ok(None) };
    let content_type = image_type(&path).ok_or_else(|| ApiError::new(0, "invalid-input"))?;
    let size_bytes = fs::metadata(&path).map_err(|_| ApiError::new(0, "storage"))?.len();
    let data_url = if size_bytes > max_bytes {
        None
    } else {
        let bytes = fs::read(&path).map_err(|_| ApiError::new(0, "storage"))?;
        Some(format!("data:{content_type};base64,{}", STANDARD.encode(bytes)))
    };
    Ok(Some(PickedImage { name: file_name(&path), size_bytes, data_url }))
}