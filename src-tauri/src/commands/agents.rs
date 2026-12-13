use tauri::AppHandle;

use crate::application::agents::{self, Agent, AgentsState};
use crate::backend::api::ApiError;

#[tauri::command]
pub fn agents_list() -> Vec<Agent> {
    agents::list()
}

#[tauri::command]
pub fn agents_state(app: AppHandle) -> AgentsState {
    agents::state(&app)
}

#[tauri::command]
pub fn agents_set(app: AppHandle, agent: String, is_enabled: bool) -> Result<AgentsState, ApiError> {
    agents::set(&app, &agent, is_enabled).map_err(|code| ApiError::new(0, &code))
}

#[tauri::command]
pub fn agents_set_sounds(app: AppHandle, is_enabled: bool) -> Result<AgentsState, ApiError> {
    agents::set_sounds(&app, is_enabled).map_err(|_| ApiError::new(0, "storage"))
}