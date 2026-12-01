use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

use crate::application::ui::window::{browser_defaults, menu};
use crate::backend::api::ApiError;

const EDITOR_WINDOW_PREFIX: &str = "editor-";
const EDITOR_WINDOW_SIZE: (f64, f64) = (1360.0, 860.0);
const EDITOR_WINDOW_MIN_SIZE: (f64, f64) = (1000.0, 640.0);
const REVEAL_EVENT: &str = "editor:reveal";
const ASK_EVENT: &str = "editor:ask";
const ASK_LIMIT: usize = 4000;

#[derive(Clone, Serialize)]
struct Reveal {
    project: String,
    file: String,
    line: u32
}

#[derive(Clone, Serialize)]
struct Ask {
    project: String,
    prompt: String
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
pub async fn editor_open(app: AppHandle, project: String, file: Option<String>, line: Option<u32>, ask: Option<String>) -> Result<(), ApiError> {
    if !is_project_id(&project) || file.as_deref().is_some_and(|file| !is_file_path(file)) {
        return Err(ApiError::new(0, "invalid-input"));
    }
    let ask = ask.map(|prompt| prompt.chars().take(ASK_LIMIT).collect::<String>()).filter(|prompt| !prompt.trim().is_empty());
    let line = line.unwrap_or(1).max(1);
    let label = format!("{EDITOR_WINDOW_PREFIX}{project}");
    if let Some(window) = app.get_webview_window(&label) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        if let Some(prompt) = ask {
            let _ = app.emit_to(label.as_str(), ASK_EVENT, Ask { project: project.clone(), prompt });
        }
        if let Some(file) = file {
            let _ = app.emit_to(label.as_str(), REVEAL_EVENT, Reveal { project, file, line });
        }
        return Ok(());
    }
    let mut query: Vec<String> = Vec::new();
    if let Some(file) = &file {
        query.push(format!("file={}&line={line}", encode(file)));
    }
    if let Some(prompt) = &ask {
        query.push(format!("ask={}", encode(prompt).replace('/', "%2F")));
    }
    let address = if query.is_empty() { format!("editor/{project}") } else { format!("editor/{project}?{}", query.join("&")) };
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