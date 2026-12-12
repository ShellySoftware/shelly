use serde::Serialize;
use tauri::{AppHandle, Emitter, Runtime};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};

use crate::application::ui::taskbar;

pub const LAUNCH_ARG: &str = "--autostart";
pub const CHANGED_EVENT: &str = "autostart:changed";

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AutostartState {
    pub is_enabled: bool,
    pub is_locked: bool
}

pub fn plugin<R: Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec![LAUNCH_ARG]))
}

pub fn is_launched_by_system() -> bool {
    std::env::args().skip(1).any(|arg| arg == LAUNCH_ARG)
}

pub fn state(app: &AppHandle) -> AutostartState {
    let is_locked = taskbar::is_enabled(app);
    let is_enabled = app.autolaunch().is_enabled().unwrap_or(false);
    AutostartState { is_enabled: is_enabled || is_locked, is_locked }
}

pub fn set(app: &AppHandle, is_enabled: bool) -> Result<AutostartState, String> {
    if !is_enabled && taskbar::is_enabled(app) {
        return Err("locked".to_string());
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

pub fn follow_taskbar(app: &AppHandle) {
    if taskbar::is_enabled(app) {
        let _ = app.autolaunch().enable();
    }
    let _ = app.emit(CHANGED_EVENT, state(app));
}

pub fn setup(app: &AppHandle) {
    let manager = app.autolaunch();
    let is_enabled = manager.is_enabled().unwrap_or(false);
    if is_enabled || taskbar::is_enabled(app) {
        let _ = manager.enable();
    }
}