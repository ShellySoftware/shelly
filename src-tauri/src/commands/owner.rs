use reqwest::Method;
use serde_json::{json, Value};
use tauri::{AppHandle, Manager};

use crate::application::device::{device_id, device_name};
use crate::application::session::{self, AppState};
use crate::backend::api::{self, ApiError};

fn device(app: &AppHandle) -> Value {
    match device_id(&app.state::<AppState>().data_dir) {
        Some(id) => json!({ "name": device_name(), "id": id }),
        None => json!({ "name": device_name() })
    }
}

fn token_of(value: &Value) -> Result<String, ApiError> {
    value.get("token").and_then(Value::as_str).map(str::to_string).ok_or_else(|| ApiError::new(0, "server-unavailable"))
}

#[tauri::command]
pub async fn owner_sign_in(app: AppHandle, password: String, code: String) -> Result<(), ApiError> {
    let origin = api::origin(&app)?;
    let body = json!({ "password": password, "code": code, "device": device(&app) });
    let response = api::send(&origin, Method::POST, "/owner/sign-in", None, Some(&body)).await?;
    session::store_token(&app, &token_of(&response)?).map_err(|_| ApiError::new(0, "storage"))
}

#[tauri::command]
pub async fn owner_setup_finish(app: AppHandle, setup_token: String, code: String) -> Result<Value, ApiError> {
    let origin = api::origin(&app)?;
    let body = json!({ "setupToken": setup_token, "code": code, "device": device(&app) });
    let response = api::send(&origin, Method::POST, "/owner/setup/finish", None, Some(&body)).await?;
    session::store_token(&app, &token_of(&response)?).map_err(|_| ApiError::new(0, "storage"))?;
    Ok(json!({ "recoveryCodes": response.get("recoveryCodes").cloned().unwrap_or(Value::Array(Vec::new())) }))
}