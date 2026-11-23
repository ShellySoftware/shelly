use tauri::AppHandle;

use crate::backend::api::ApiError;
use crate::backend::pages;

#[tauri::command]
pub fn project_page_open(app: AppHandle, project: String) -> Result<String, ApiError> {
    if !pages::is_project_id(&project) {
        return Err(ApiError::new(0, "invalid-input"));
    }
    pages::open(&app, &project)
}

#[tauri::command]
pub fn project_page_close(app: AppHandle, url: String) {
    pages::close(&app, &url);
}