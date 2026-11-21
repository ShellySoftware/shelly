use tauri::window::Color;
use tauri::{AppHandle, Manager};

use crate::application::locale::Language;
use crate::application::session::AppState;
use crate::application::settings;
use crate::application::ui::tray;
use crate::backend::api::ApiError;
use crate::MAIN_WINDOW;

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
    let window = app.get_webview_window(MAIN_WINDOW).ok_or_else(|| ApiError::new(0, "invalid-input"))?;
    window.set_background_color(Some(color)).map_err(|_| ApiError::new(0, "invalid-input"))
}