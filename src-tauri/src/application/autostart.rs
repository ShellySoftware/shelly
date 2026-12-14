use serde::Serialize;
use tauri::{AppHandle, Emitter, Runtime};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};

pub const LAUNCH_ARG: &str = "--autostart";
pub const CHANGED_EVENT: &str = "autostart:changed";

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AutostartState {
    pub is_enabled: bool
}

pub fn plugin<R: Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec![LAUNCH_ARG]))
}

pub fn is_launched_by_system() -> bool {
    std::env::args().skip(1).any(|arg| arg == LAUNCH_ARG)
}

pub fn state(app: &AppHandle) -> AutostartState {
    AutostartState { is_enabled: app.autolaunch().is_enabled().unwrap_or(false) }
}

pub fn set(app: &AppHandle, is_enabled: bool) -> Result<AutostartState, String> {
    if tauri::is_dev() {
        return Err("dev".into());
    }
    let manager = app.autolaunch();
    if is_enabled {
        manager.enable().map_err(|error| error.to_string())?;
    } else {
        manager.disable().map_err(|error| error.to_string())?;
    }
    let current = state(app);
    let _ = app.emit(CHANGED_EVENT, current);
    Ok(current)
}

pub fn setup(app: &AppHandle) {
    if tauri::is_dev() {
        return;
    }
    let manager = app.autolaunch();
    if manager.is_enabled().unwrap_or(false) {
        let _ = manager.enable();
    }
}