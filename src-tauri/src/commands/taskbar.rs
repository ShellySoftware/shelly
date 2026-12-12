use tauri::AppHandle;

use crate::application::ui::taskbar::{self, TaskbarState};
use crate::application::ui::tray;
use crate::backend::api::ApiError;

#[tauri::command]
pub fn taskbar_state(app: AppHandle) -> TaskbarState {
    taskbar::state(&app)
}

#[tauri::command]
pub async fn taskbar_set(app: AppHandle, is_enabled: bool) -> Result<TaskbarState, ApiError> {
    taskbar::set(&app, is_enabled).map_err(|error| ApiError::new(0, if error == "unsupported" { "unsupported" } else { "unknown" }))
}

#[tauri::command]
pub fn taskbar_open_shelly(app: AppHandle) {
    tray::show_main_window(&app);
}