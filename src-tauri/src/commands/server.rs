use reqwest::Method;
use tauri::{AppHandle, Manager, State};

use crate::application::session::{self, AppState};
use crate::application::settings;
use crate::backend::api::{self, ApiError};
use crate::backend::server;

#[tauri::command]
pub fn server_address(state: State<'_, AppState>) -> Option<String> {
    state.origin()
}

#[tauri::command]
pub async fn server_connect(app: AppHandle, address: String) -> Result<String, ApiError> {
    let url = server::normalize(&address).ok_or_else(|| ApiError::new(0, "invalid-address"))?;
    let origin = server::origin(&url);
    let health = api::send(&origin, Method::GET, "/health", None, None).await?;
    if health.get("mysql").is_none() || health.get("redis").is_none() {
        return Err(ApiError::new(0, "not-shelly"));
    }
    let state = app.state::<AppState>();
    if state.origin().as_deref() != Some(origin.as_str()) {
        session::forget_token(&app);
        let mut settings = state.settings.lock().map_err(|_| ApiError::new(0, "storage"))?;
        settings.server = Some(origin.clone());
        settings::save(&state.data_dir, &settings).map_err(|_| ApiError::new(0, "storage"))?;
    }
    Ok(origin)
}

#[tauri::command]
pub fn server_forget(app: AppHandle) -> Result<(), ApiError> {
    session::forget_token(&app);
    let state = app.state::<AppState>();
    let mut settings = state.settings.lock().map_err(|_| ApiError::new(0, "storage"))?;
    settings.server = None;
    settings::save(&state.data_dir, &settings).map_err(|_| ApiError::new(0, "storage"))
}