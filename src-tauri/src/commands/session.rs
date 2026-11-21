use reqwest::Method;
use tauri::AppHandle;

use crate::application::session;
use crate::backend::api;

#[tauri::command]
pub fn session_is_signed_in(app: AppHandle) -> bool {
    session::token(&app).is_some()
}

#[tauri::command]
pub async fn session_sign_out(app: AppHandle) {
    if session::token(&app).is_some() {
        let _ = api::authed(&app, Method::POST, "/sessions/sign-out", None).await;
    }
    session::forget_token(&app);
}