use tauri::AppHandle;

use crate::application::ui::widgets::{self, Glass, NewWidget, PlacedWidget};
use crate::backend::api::ApiError;

#[tauri::command]
pub fn widgets_list(app: AppHandle) -> Vec<PlacedWidget> {
    widgets::list(&app)
}

#[tauri::command]
pub fn widget_get(app: AppHandle, key: String) -> Option<PlacedWidget> {
    widgets::get(&app, &key)
}

#[tauri::command]
pub async fn widget_add(app: AppHandle, widget: NewWidget) -> Result<PlacedWidget, ApiError> {
    widgets::add(&app, widget).map_err(|error| ApiError::new(0, if error == "limit" || error == "invalid-input" { &error } else { "storage" }))
}

#[tauri::command]
pub async fn widget_remove(app: AppHandle, key: String) -> Result<(), ApiError> {
    widgets::remove(&app, &key).map_err(|_| ApiError::new(0, "storage"))
}

#[tauri::command]
pub async fn widget_set_on_top(app: AppHandle, key: String, is_on_top: bool) -> Result<(), ApiError> {
    widgets::set_on_top(&app, &key, is_on_top).map_err(|_| ApiError::new(0, "storage"))
}

#[tauri::command]
pub fn widget_painted(app: AppHandle, key: String) {
    widgets::painted(&app, &key);
}

#[tauri::command]
pub fn widget_set_glass(app: AppHandle, key: String, is_on: bool) -> Glass {
    widgets::set_glass(&app, &key, is_on)
}

#[tauri::command]
pub async fn widgets_reload(app: AppHandle, project: String, widgets: Vec<NewWidget>, key: Option<String>) -> Result<(), ApiError> {
    widgets::reload(&app, &project, widgets, key.as_deref()).map_err(|_| ApiError::new(0, "storage"))
}