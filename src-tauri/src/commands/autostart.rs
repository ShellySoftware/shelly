use tauri::AppHandle;

use crate::application::autostart::{self, AutostartState};
use crate::backend::api::ApiError;

#[tauri::command]
pub fn autostart_state(app: AppHandle) -> AutostartState {
    autostart::state(&app)
}

#[tauri::command]
pub async fn autostart_set(app: AppHandle, is_enabled: bool) -> Result<AutostartState, ApiError> {
    autostart::set(&app, is_enabled).map_err(|error| ApiError::new(0, if error == "locked" { "locked" } else { "unknown" }))
}