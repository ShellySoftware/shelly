use tauri::window::Color;
use tauri::plugin::PermissionState;
use tauri::{AppHandle, Manager};
use tauri_plugin_notification::NotificationExt;

use crate::application::locale::Language;
use crate::application::session::AppState;
use crate::application::settings;
use crate::application::ui::{island, tray, widgets};
use crate::backend::api::ApiError;

#[tauri::command]
pub fn app_set_language(app: AppHandle, language: String) -> Result<(), ApiError> {
    let language = Language::parse(&language).ok_or_else(|| ApiError::new(0, "invalid-input"))?;
    let state = app.state::<AppState>();
    let mut settings = state.settings.lock().map_err(|_| ApiError::new(0, "storage"))?;
    if settings.language.as_deref() != Some(language.code()) {
        settings.language = Some(language.code().to_string());
        settings::save(&state.data_dir, &settings).map_err(|_| ApiError::new(0, "storage"))?;
    }
    tray::set_language(&app, language);
    Ok(())
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceNotifications {
    is_enabled: bool,
    is_allowed: bool
}

fn stored_device_notifications(app: &AppHandle) -> bool {
    let state = app.state::<AppState>();
    let enabled = state.settings.lock().map(|settings| settings.device_notifications).unwrap_or(None);
    enabled.unwrap_or(true)
}

fn save_device_notifications(app: &AppHandle, is_enabled: bool) -> Result<(), ApiError> {
    let state = app.state::<AppState>();
    let mut settings = state.settings.lock().map_err(|_| ApiError::new(0, "storage"))?;
    settings.device_notifications = Some(is_enabled);
    settings::save(&state.data_dir, &settings).map_err(|_| ApiError::new(0, "storage"))
}

#[tauri::command]
pub fn app_device_notifications(app: AppHandle) -> DeviceNotifications {
    let is_allowed = !matches!(app.notification().permission_state(), Ok(PermissionState::Denied));
    DeviceNotifications { is_enabled: stored_device_notifications(&app) && is_allowed, is_allowed }
}

#[tauri::command]
pub fn app_set_device_notifications(app: AppHandle, is_enabled: bool) -> Result<DeviceNotifications, ApiError> {
    if !is_enabled {
        save_device_notifications(&app, false)?;
        return Ok(DeviceNotifications { is_enabled: false, is_allowed: !matches!(app.notification().permission_state(), Ok(PermissionState::Denied)) });
    }
    let permission = match app.notification().permission_state() {
        Ok(PermissionState::Granted) => PermissionState::Granted,
        _ => app.notification().request_permission().unwrap_or(PermissionState::Denied)
    };
    let is_allowed = matches!(permission, PermissionState::Granted);
    save_device_notifications(&app, is_allowed)?;
    Ok(DeviceNotifications { is_enabled: is_allowed, is_allowed })
}

fn parse_color(hex: &str) -> Option<Color> {
    let hex = hex.trim().strip_prefix('#')?;
    if hex.len() != 6 || !hex.is_ascii() {
        return None;
    }
    let channel = |index: usize| u8::from_str_radix(&hex[index..index + 2], 16).ok();
    Some(Color(channel(0)?, channel(2)?, channel(4)?, 255))
}

#[tauri::command]
pub fn app_set_background(app: AppHandle, color: String) -> Result<(), ApiError> {
    let color = parse_color(&color).ok_or_else(|| ApiError::new(0, "invalid-input"))?;
    for window in app.webview_windows().values().filter(|window| window.label() != island::ISLAND_WINDOW && !window.label().starts_with(widgets::WINDOW_PREFIX)) {
        window.set_background_color(Some(color)).map_err(|_| ApiError::new(0, "invalid-input"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn app_open_github(path: String) -> Result<(), ApiError> {
    let is_safe = path.starts_with('/') && path.chars().all(|char| char.is_ascii_alphanumeric() || "/-_.?=&".contains(char));
    if !is_safe {
        return Err(ApiError::new(0, "invalid-input"));
    }
    let url = format!("https://github.com{path}");
    #[cfg(target_os = "windows")]
    let result = std::process::Command::new("rundll32").args(["url.dll,FileProtocolHandler", &url]).spawn();
    #[cfg(target_os = "macos")]
    let result = std::process::Command::new("open").arg(&url).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let result = std::process::Command::new("xdg-open").arg(&url).spawn();
    result.map(|_| ()).map_err(|_| ApiError::new(0, "unknown"))
}