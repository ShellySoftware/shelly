use tauri::AppHandle;

use crate::application::ui::island::{self, HitArea, IslandState};
use crate::backend::api::ApiError;

#[tauri::command]
pub fn island_state(app: AppHandle) -> IslandState {
    island::state(&app)
}

#[tauri::command]
pub async fn island_set(app: AppHandle, is_enabled: bool) -> Result<IslandState, ApiError> {
    island::set(&app, is_enabled).map_err(|_| ApiError::new(0, "storage"))
}

#[tauri::command]
pub fn island_hit(area: Option<HitArea>) {
    island::set_hit(area);
}

#[tauri::command]
pub fn island_open(app: AppHandle, path: Option<String>) {
    if crate::application::session::is_guest() {
        if let Ok(exe) = std::env::current_exe() {
            let _ = std::process::Command::new(exe).spawn();
        }
        return;
    }
    island::open_main(&app, path);
}

#[tauri::command]
pub fn island_dock() -> island::Dock {
    island::dock()
}

#[tauri::command]
pub fn island_title(app: AppHandle, title: Option<String>) {
    island::set_title(&app, title.map(|text| text.chars().take(40).collect()));
}

#[tauri::command]
pub fn island_painted() {
    island::painted();
}