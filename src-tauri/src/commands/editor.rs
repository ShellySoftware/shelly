use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

use crate::application::ui::window::{browser_defaults, menu};
use crate::backend::api::ApiError;

const EDITOR_WINDOW_PREFIX: &str = "editor-";
const EDITOR_WINDOW_SIZE: (f64, f64) = (1360.0, 860.0);
const EDITOR_WINDOW_MIN_SIZE: (f64, f64) = (1000.0, 640.0);
const REVEAL_EVENT: &str = "editor:reveal";

#[derive(Clone, Serialize)]
struct Reveal {
    project: String,
    file: String,
    line: u32
}

fn is_file_path(file: &str) -> bool {
    !file.is_empty() && file.len() <= 512 && !file.split('/').any(|part| part.is_empty() || part == "." || part == "..") && !file.chars().any(char::is_control)
}

fn encode(text: &str) -> String {
    text.bytes()
        .map(|byte| if byte.is_ascii_alphanumeric() || b"-_.~/".contains(&byte) { (byte as char).to_string() } else { format!("%{byte:02X}") })
        .collect()
}

fn is_project_id(project: &str) -> bool {
    !project.is_empty() && project.len() <= 64 && project.chars().all(|symbol| symbol.is_ascii_alphanumeric() || symbol == '-' || symbol == '_')
}

#[tauri::command]
pub async fn editor_open(app: AppHandle, project: String, file: Option<String>, line: Option<u32>) -> Result<(), ApiError> {
    if !is_project_id(&project) || file.as_deref().is_some_and(|file| !is_file_path(file)) {
        return Err(ApiError::new(0, "invalid-input"));
    }
    let line = line.unwrap_or(1).max(1);
    let label = format!("{EDITOR_WINDOW_PREFIX}{project}");
    if let Some(window) = app.get_webview_window(&label) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        if let Some(file) = file {
            let _ = app.emit_to(label.as_str(), REVEAL_EVENT, Reveal { project, file, line });
        }
        return Ok(());
    }
    let address = match &file {
        Some(file) => format!("editor/{project}?file={}&line={line}", encode(file)),
        None => format!("editor/{project}")
    };
    let window = WebviewWindowBuilder::new(&app, &label, WebviewUrl::App(address.into()))
        .title("Shelly")
        .inner_size(EDITOR_WINDOW_SIZE.0, EDITOR_WINDOW_SIZE.1)
        .min_inner_size(EDITOR_WINDOW_MIN_SIZE.0, EDITOR_WINDOW_MIN_SIZE.1)
        .decorations(false)
        .disable_drag_drop_handler()
        .build()
        .map_err(|_| ApiError::new(0, "unknown"))?;
    menu::track(&window);
    browser_defaults::lock(&window);
    Ok(())
}