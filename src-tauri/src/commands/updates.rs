use tauri::AppHandle;

use crate::backend::api::ApiError;
use crate::backend::updates::{self, UpdatesInfo};

#[tauri::command]
pub async fn app_updates_check(server_version: Option<String>) -> Result<UpdatesInfo, ApiError> {
    updates::check(server_version.filter(|version| updates::parts(version).is_some())).await
}

#[tauri::command]
pub async fn app_update_install(app: AppHandle, version: String) -> Result<(), ApiError> {
    if updates::parts(&version).is_none() {
        return Err(ApiError::new(0, "invalid-input"));
    }
    updates::install(&app, &version).await?;
    app.restart();
}