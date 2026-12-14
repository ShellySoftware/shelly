use tauri::AppHandle;

use crate::application::ui::project_window::{self, Size};
use crate::backend::api::ApiError;

fn failed(error: String) -> ApiError {
    ApiError::new(0, if error == "invalid-input" || error == "unsupported" { &error } else { "storage" })
}

#[tauri::command]
pub async fn project_window_open(app: AppHandle, project: String, size: Option<Size>, has_titlebar: Option<bool>) -> Result<(), ApiError> {
    project_window::open(&app, &project, size, has_titlebar.unwrap_or(true)).map_err(failed)
}

#[tauri::command]
pub async fn project_window_titlebar(app: AppHandle, project: String, has_titlebar: bool) -> Result<(), ApiError> {
    project_window::set_titlebar(&app, &project, has_titlebar).map_err(failed)
}

#[tauri::command]
pub async fn project_window_icon(app: AppHandle, project: String, name: String, png: Vec<u8>) -> Result<(), ApiError> {
    project_window::set_icon(&app, &project, &name, &png).map_err(failed)
}

#[tauri::command]
pub fn project_shortcut_exists(app: AppHandle, project: String) -> bool {
    project_window::has_shortcut(&app, &project)
}

#[tauri::command]
pub async fn project_shortcut_create(app: AppHandle, project: String, name: String, png: Vec<u8>, size: Option<Size>) -> Result<(), ApiError> {
    project_window::create_shortcut(&app, &project, &name, &png, size).map_err(failed)
}

#[tauri::command]
pub async fn project_shortcut_remove(app: AppHandle, project: String) -> Result<(), ApiError> {
    project_window::remove_shortcut(&app, &project).map_err(failed)
}

#[tauri::command]
pub async fn project_window_forget(app: AppHandle, project: String) -> Result<(), ApiError> {
    project_window::forget(&app, &project).map_err(failed)
}