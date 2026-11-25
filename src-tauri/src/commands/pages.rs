use reqwest::Method;
use serde_json::Value;
use tauri::AppHandle;

use crate::backend::api::{self, ApiError};
use crate::backend::pages;

const VIEW_PREFIX: &str = "/api/view/";

#[tauri::command]
pub fn project_page_open(app: AppHandle, project: String) -> Result<String, ApiError> {
    if !pages::is_project_id(&project) {
        return Err(ApiError::new(0, "invalid-input"));
    }
    pages::open(&app, &project)
}

#[tauri::command]
pub fn project_page_close(app: AppHandle, url: String) {
    pages::close(&app, &url);
}

#[tauri::command]
pub fn site_open(url: String) -> Result<(), ApiError> {
    let is_site = (url.starts_with("http://") || url.starts_with("https://"))
        && url.chars().all(|char| char.is_ascii_alphanumeric() || ":/.-_".contains(char));
    if !is_site {
        return Err(ApiError::new(0, "invalid-input"));
    }
    open::that_detached(url).map_err(|_| ApiError::new(0, "unknown"))
}

#[tauri::command]
pub fn help_open(page: String) -> Result<(), ApiError> {
    let url = match page.as_str() {
        "cloudflare-tokens" => "https://dash.cloudflare.com/profile/api-tokens",
        "tailscale" => "https://tailscale.com/download",
        _ => return Err(ApiError::new(0, "invalid-input")),
    };
    open::that_detached(url).map_err(|_| ApiError::new(0, "unknown"))
}

#[tauri::command]
pub async fn project_open_in_browser(app: AppHandle, project: String, theme: String, language: String) -> Result<(), ApiError> {
    if !pages::is_project_id(&project) {
        return Err(ApiError::new(0, "invalid-input"));
    }
    let answer = api::authed(&app, Method::POST, &format!("/projects/{project}/view-link"), None).await?;
    let path = answer
        .get("path")
        .and_then(Value::as_str)
        .filter(|path| path.starts_with(VIEW_PREFIX) && path.chars().all(|char| char.is_ascii_alphanumeric() || "/-_".contains(char)))
        .ok_or_else(|| ApiError::new(0, "unknown"))?;
    let theme = if theme == "dark" { "dark" } else { "light" };
    let language = if language == "ru" { "ru" } else { "en" };
    let origin = api::origin(&app)?;
    open::that_detached(format!("{origin}{path}?theme={theme}&language={language}")).map_err(|_| ApiError::new(0, "unknown"))
}