use crate::application::computer::{self, Computer, PARTS};

#[tauri::command]
pub async fn computer_read(parts: Vec<String>) -> Computer {
    let parts: Vec<String> = parts.into_iter().filter(|part| PARTS.contains(&part.as_str())).collect();
    tauri::async_runtime::spawn_blocking(move || computer::read(&parts)).await.unwrap_or_default()
}