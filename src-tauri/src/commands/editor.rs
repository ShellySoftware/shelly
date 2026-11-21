use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

use crate::application::ui::window::menu;
use crate::backend::api::ApiError;

const EDITOR_WINDOW_PREFIX: &str = "editor-";
const EDITOR_WINDOW_SIZE: (f64, f64) = (1360.0, 860.0);
const EDITOR_WINDOW_MIN_SIZE: (f64, f64) = (1000.0, 640.0);

fn is_project_id(project: &str) -> bool {
    !project.is_empty() && project.len() <= 64 && project.chars().all(|symbol| symbol.is_ascii_alphanumeric() || symbol == '-' || symbol == '_')
}

#[tauri::command]
pub async fn editor_open(app: AppHandle, project: String) -> Result<(), ApiError> {
    if !is_project_id(&project) {
        return Err(ApiError::new(0, "invalid-input"));
    }
    let label = format!("{EDITOR_WINDOW_PREFIX}{project}");
    if let Some(window) = app.get_webview_window(&label) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        return Ok(());
    }
    let window = WebviewWindowBuilder::new(&app, &label, WebviewUrl::App(format!("editor/{project}").into()))
        .title("Shelly")
        .inner_size(EDITOR_WINDOW_SIZE.0, EDITOR_WINDOW_SIZE.1)
        .min_inner_size(EDITOR_WINDOW_MIN_SIZE.0, EDITOR_WINDOW_MIN_SIZE.1)
        .decorations(false)
        .build()
        .map_err(|_| ApiError::new(0, "unknown"))?;
    menu::track(&window);
    Ok(())
}