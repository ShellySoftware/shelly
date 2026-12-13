use tauri::{AppHandle, Emitter};

use crate::backend::api::ApiError;
use crate::backend::installer::{self, Installed, Target};
use crate::backend::local::{self, LocalState};

#[tauri::command]
pub async fn install_server(app: AppHandle, host: String, user: String, password: String, fingerprint: Option<String>, with_zfs: bool) -> Result<Installed, ApiError> {
    let (host, port) = installer::split_host(&host).ok_or_else(|| ApiError::new(0, "invalid-address"))?;
    let user = user.trim().to_string();
    if user.is_empty() || user.len() > 64 || password.is_empty() || password.len() > 256 {
        return Err(ApiError::new(0, "invalid-input"));
    }
    let fingerprint = fingerprint.filter(|value| value.starts_with("SHA256:") && value.len() <= 100);
    let progress = |payload| {
        let _ = app.emit("install:progress", payload);
    };
    installer::install(&progress, Target { host, port, user, password, fingerprint, with_zfs }).await
}

#[tauri::command]
pub async fn local_server_state(app: AppHandle) -> LocalState {
    local::status(&app).await
}

#[tauri::command]
pub async fn local_server_enable_wsl(app: AppHandle) -> Result<&'static str, ApiError> {
    local::enable(&app).await
}

#[tauri::command]
pub async fn local_server_restart_computer() {
    local::restart_computer()
}

#[tauri::command]
pub async fn local_server_start(app: AppHandle, port: u16) -> Result<(), ApiError> {
    local::start(&app, port).await
}

#[tauri::command]
pub async fn local_server_memory() -> local::MemoryLimit {
    local::memory().await
}

#[tauri::command]
pub async fn local_server_set_memory(limit_gb: Option<u32>, port: u16) -> Result<local::MemoryLimit, ApiError> {
    local::set_memory(limit_gb, port).await
}

#[tauri::command]
pub async fn local_server_stop(app: AppHandle) {
    local::stop(&app).await
}

#[tauri::command]
pub async fn local_server_remove(app: AppHandle) -> Result<(), ApiError> {
    local::remove(&app).await
}

#[tauri::command]
pub async fn local_server_install(app: AppHandle) -> Result<Installed, ApiError> {
    let progress = |payload| {
        let _ = app.emit("install:progress", payload);
    };
    local::install(&app, &progress).await
}