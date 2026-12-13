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
const SKIPPED_FOLDERS: [&str; 10] = ["node_modules", ".git", "dist", ".next", ".nuxt", ".turbo", ".cache", ".vite", ".svelte-kit", "coverage"];
const FOLDER_FILE_BYTES: u64 = 10_000_000;
const FOLDER_PAYLOAD: u64 = 60_000_000;
const FOLDER_FILES: usize = 5000;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FolderFile {
    path: String,
    size_bytes: u64,
    base64: Option<String>
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PickedFolder {
    name: String,
    files: Vec<FolderFile>
}

fn read_folder(root: &Path) -> Result<Vec<FolderFile>, ApiError> {
    let too_big = || ApiError::new(0, "folder-too-big");
    let mut files = Vec::new();
    let mut payload = 0u64;
    let mut pending = vec![root.to_path_buf()];
    while let Some(folder) = pending.pop() {
        let Ok(entries) = fs::read_dir(&folder) else { continue };
        for entry in entries.flatten() {
            let path = entry.path();
            let Ok(kind) = entry.file_type() else { continue };
            if kind.is_symlink() {
                continue;
            }
            if kind.is_dir() {
                if !SKIPPED_FOLDERS.contains(&file_name(&path).as_str()) {
                    pending.push(path);
                }
                continue;
            }
            let Ok(relative) = path.strip_prefix(root) else { continue };
            let relative = relative.to_string_lossy().replace('\\', "/");
            let size = entry.metadata().map(|metadata| metadata.len()).unwrap_or(0);
            let base64 = if size <= FOLDER_FILE_BYTES {
                payload += size;
                if payload > FOLDER_PAYLOAD {
                    return Err(too_big());
                }
                Some(STANDARD.encode(fs::read(&path).map_err(|_| ApiError::new(0, "unknown"))?))
            } else {
                None
            };
            files.push(FolderFile { path: relative, size_bytes: size, base64 });
            if files.len() > FOLDER_FILES {
                return Err(too_big());
            }
        }
    }
    Ok(files)
}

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
pub async fn dialog_pick_folder(window: WebviewWindow, title: String) -> Result<Option<PickedFolder>, ApiError> {
    let Some(picked) = window.dialog().file().set_parent(&window).set_title(title).blocking_pick_folder() else { return Ok(None) };
    let root = picked.into_path().map_err(|_| ApiError::new(0, "unknown"))?;
    let name = file_name(&root);
    let files = tauri::async_runtime::spawn_blocking(move || read_folder(&root)).await.map_err(|_| ApiError::new(0, "unknown"))??;
    Ok(Some(PickedFolder { name, files }))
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