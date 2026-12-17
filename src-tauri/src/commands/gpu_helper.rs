use tauri::AppHandle;

use crate::application::gpu_helper::{self, HelperStatus};

#[tauri::command]
pub fn gpu_helper_status(app: AppHandle) -> HelperStatus {
    gpu_helper::status(&app)
}

#[tauri::command]
pub fn gpu_helper_start(app: AppHandle) -> HelperStatus {
    gpu_helper::start(&app);
    gpu_helper::status(&app)
}

#[tauri::command]
pub fn gpu_helper_stop(app: AppHandle) -> HelperStatus {
    gpu_helper::stop(&app)
}

#[tauri::command]
pub fn gpu_helper_dismiss(app: AppHandle) -> HelperStatus {
    gpu_helper::dismiss(&app)
}

#[tauri::command]
pub fn gpu_helper_set_auto(app: AppHandle, is_enabled: bool) -> Result<HelperStatus, String> {
    gpu_helper::set_auto(&app, is_enabled)
}