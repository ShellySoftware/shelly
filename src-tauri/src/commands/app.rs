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

#[tauri::command]
pub fn app_language(app: AppHandle) -> Option<String> {
    let state = app.state::<AppState>();
    let settings = state.settings.lock().ok()?;
    settings.language.as_deref().and_then(Language::parse).map(|language| language.code().to_string())
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Welcome {
    is_needed: bool,
    can_add_to_menu: bool
}

fn appimage() -> Option<std::path::PathBuf> {
    if cfg!(target_os = "linux") {
        std::env::var_os("APPIMAGE").map(std::path::PathBuf::from)
    } else {
        None
    }
}

#[tauri::command]
pub fn app_welcome(app: AppHandle) -> Welcome {
    let state = app.state::<AppState>();
    let is_fresh = state.settings.lock().map(|settings| settings.welcomed != Some(true) && settings.servers.is_empty()).unwrap_or(false);
    Welcome { is_needed: !cfg!(windows) && is_fresh, can_add_to_menu: appimage().is_some() }
}

#[tauri::command]
pub fn app_finish_welcome(app: AppHandle, is_in_menu: bool) -> Result<(), ApiError> {
    if is_in_menu {
        if let Some(image) = appimage() {
            add_to_menu(&app, &image).map_err(|_| ApiError::new(0, "storage"))?;
        }
    }
    let state = app.state::<AppState>();
    let mut settings = state.settings.lock().map_err(|_| ApiError::new(0, "storage"))?;
    settings.welcomed = Some(true);
    settings::save(&state.data_dir, &settings).map_err(|_| ApiError::new(0, "storage"))
}

const MENU_ICON: &[u8] = include_bytes!("../../icons/128x128@2x.png");

fn menu_entry(image: &str, icon: &str) -> String {
    let quoted = image.replace('\\', "\\\\").replace('"', "\\\"").replace('`', "\\`").replace('$', "\\$");
    let line = |text: &str| text.replace(['\n', '\r'], " ");
    format!(
        "[Desktop Entry]\nType=Application\nName=Shelly\nComment=Home server\nExec=\"{quoted}\"\nIcon={}\nTerminal=false\nCategories=Utility;Network;\nStartupWMClass=shelly\n",
        line(icon)
    )
}

fn add_to_menu(app: &AppHandle, image: &std::path::Path) -> Result<(), String> {
    let data = app.path().data_dir().map_err(|error| error.to_string())?;
    let icon = app.state::<AppState>().data_dir.join("shelly.png");
    std::fs::create_dir_all(icon.parent().ok_or("storage")?).map_err(|error| error.to_string())?;
    std::fs::write(&icon, MENU_ICON).map_err(|error| error.to_string())?;
    let folder = data.join("applications");
    std::fs::create_dir_all(&folder).map_err(|error| error.to_string())?;
    let entry = menu_entry(&image.display().to_string(), &icon.display().to_string());
    std::fs::write(folder.join("shelly.desktop"), entry).map_err(|error| error.to_string())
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

#[cfg(test)]
mod tests {
    use super::menu_entry;

    #[test]
    fn writes_a_menu_entry_for_the_appimage() {
        let entry = menu_entry("/home/me/Apps/Shelly \"new\"$.AppImage", "/home/me/.local/share/app.shelly.desktop/shelly.png");
        assert!(entry.starts_with("[Desktop Entry]\n"));
        assert!(entry.contains("Exec=\"/home/me/Apps/Shelly \\\"new\\\"\\$.AppImage\"\n"));
        assert!(entry.contains("Icon=/home/me/.local/share/app.shelly.desktop/shelly.png\n"));
        assert!(entry.contains("Name=Shelly\n"));
    }
}