use reqwest::Method;
use serde_json::Value;
use tauri::AppHandle;

use crate::backend::api::{self, ApiError};

fn method_of(name: &str) -> Option<Method> {
    match name {
        "GET" => Some(Method::GET),
        "POST" => Some(Method::POST),
        "DELETE" => Some(Method::DELETE),
        _ => None
    }
}

#[tauri::command]
pub async fn api_request(app: AppHandle, method: String, path: String, body: Option<Value>) -> Result<Value, ApiError> {
    let method = method_of(&method).ok_or_else(|| ApiError::new(0, "invalid-input"))?;
    if !api::is_allowed_path(&path) {
        return Err(ApiError::new(0, "invalid-input"));
    }
    api::authed(&app, method, &path, body.as_ref()).await
}