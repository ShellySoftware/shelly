use tauri::AppHandle;

use crate::application::ui::taskbar::{self, TaskbarState, Thumb};
use crate::application::ui::tray;
use crate::backend::api::ApiError;

#[tauri::command]
pub fn taskbar_state(app: AppHandle) -> TaskbarState {
    taskbar::state(&app)
}

#[tauri::command]
pub async fn taskbar_set(app: AppHandle, is_enabled: bool) -> Result<TaskbarState, ApiError> {
    taskbar::set(&app, is_enabled).map_err(|error| ApiError::new(0, if error == "unsupported" { "unsupported" } else { "unknown" }))
}

#[tauri::command]
pub fn taskbar_open_shelly(app: AppHandle) {
    tray::show_main_window(&app);
}

#[cfg(windows)]
#[tauri::command]
pub fn taskbar_apps(app: AppHandle) -> Vec<taskbar::dock::DockApp> {
    taskbar::dock::snapshot(&app)
}

#[cfg(not(windows))]
#[tauri::command]
pub fn taskbar_apps() -> Vec<()> {
    Vec::new()
}

#[tauri::command]
pub async fn taskbar_app_activate(app: AppHandle, id: String) -> bool {
    #[cfg(windows)]
    return taskbar::dock::activate(&app, &id);
    #[cfg(not(windows))]
    {
        let _ = (app, id);
        false
    }
}

#[tauri::command]
pub async fn taskbar_app_launch(app: AppHandle, id: String) -> bool {
    #[cfg(windows)]
    return taskbar::dock::launch(&app, &id);
    #[cfg(not(windows))]
    {
        let _ = (app, id);
        false
    }
}

#[tauri::command]
pub async fn taskbar_app_action(app: AppHandle, id: String, action: String) -> bool {
    #[cfg(windows)]
    {
        taskbar::popup::close(&app);
        taskbar::dock::app_action(&app, &id, &action)
    }
    #[cfg(not(windows))]
    {
        let _ = (app, id, action);
        false
    }
}

#[tauri::command]
pub async fn taskbar_window_action(app: AppHandle, id: String, action: String) -> bool {
    #[cfg(windows)]
    {
        taskbar::popup::close(&app);
        taskbar::dock::window_action(&app, &id, &action)
    }
    #[cfg(not(windows))]
    {
        let _ = (app, id, action);
        false
    }
}

#[tauri::command]
pub async fn taskbar_shelly_action(app: AppHandle, action: String) -> bool {
    #[cfg(windows)]
    {
        taskbar::popup::close(&app);
        taskbar::dock::shelly_action(&app, &action)
    }
    #[cfg(not(windows))]
    {
        let _ = (app, action);
        false
    }
}

#[tauri::command]
pub async fn taskbar_popup_open(app: AppHandle, kind: String, id: Option<String>, anchor_x: f64, anchor_width: f64, width: f64, height: f64) -> Result<(), ApiError> {
    #[cfg(windows)]
    return taskbar::popup::open(&app, &kind, id.as_deref(), anchor_x, anchor_width, width, height).map_err(|_| ApiError::new(0, "invalid-input"));
    #[cfg(not(windows))]
    {
        let _ = (app, kind, id, anchor_x, anchor_width, width, height);
        Err(ApiError::new(0, "unsupported"))
    }
}

#[tauri::command]
pub async fn taskbar_popup_ready(app: AppHandle, thumbs: Vec<Thumb>) -> Result<(), ApiError> {
    #[cfg(windows)]
    return taskbar::popup::ready(&app, thumbs).map_err(|_| ApiError::new(0, "unknown"));
    #[cfg(not(windows))]
    {
        let _ = (app, thumbs);
        Err(ApiError::new(0, "unsupported"))
    }
}

#[tauri::command]
pub async fn taskbar_popup_close(app: AppHandle) {
    #[cfg(windows)]
    taskbar::popup::close(&app);
    #[cfg(not(windows))]
    let _ = app;
}