use reqwest::Method;
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State};

use crate::application::session::{self, AppState};
use crate::application::settings::{self, SavedServer, SERVER_LIMIT};
use crate::backend::api::{self, ApiError};
use crate::backend::discovery::{self, FoundServer};
use crate::backend::server;

pub const SERVERS_EVENT: &str = "servers:changed";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ServerEntry {
    key: String,
    id: Option<String>,
    name: Option<String>,
    address: String,
    is_current: bool,
    is_signed_in: bool
}

fn storage() -> ApiError {
    ApiError::new(0, "storage")
}

pub fn notify(app: &AppHandle) {
    let _ = app.emit(SERVERS_EVENT, ());
}

#[tauri::command]
pub fn server_address(state: State<'_, AppState>) -> Option<String> {
    state.origin()
}

#[tauri::command]
pub fn server_list(app: AppHandle) -> Result<Vec<ServerEntry>, ApiError> {
    let signed_in = session::signed_in_keys(&app);
    let state = app.state::<AppState>();
    let settings = state.settings.lock().map_err(|_| storage())?;
    Ok(settings.servers.iter().map(|saved| ServerEntry {
        key: saved.key.clone(),
        id: saved.id.clone(),
        name: saved.name.clone(),
        address: saved.origin.clone(),
        is_current: settings.current.as_deref() == Some(saved.key.as_str()),
        is_signed_in: signed_in.contains(&saved.key)
    }).collect())
}

#[tauri::command]
pub async fn server_connect(app: AppHandle, address: String) -> Result<String, ApiError> {
    let url = server::normalize(&address).ok_or_else(|| ApiError::new(0, "invalid-address"))?;
    let origin = server::origin(&url);
    let health = api::send(&origin, Method::GET, "/health", None, None).await?;
    if health.get("mysql").is_none() || health.get("redis").is_none() {
        return Err(ApiError::new(0, "not-shelly"));
    }
    let id = health.get("id").and_then(|id| id.as_str()).filter(|id| discovery::is_id(id)).map(str::to_string);
    let state = app.state::<AppState>();
    let dropped = {
        let mut settings = state.settings.lock().map_err(|_| storage())?;
        let existing = settings.servers.iter().position(|saved| (id.is_some() && saved.id == id) || saved.origin == origin);
        let mut dropped = None;
        let key = match existing {
            Some(index) => {
                let saved = &mut settings.servers[index];
                saved.origin = origin.clone();
                if id.is_some() {
                    saved.id = id;
                }
                saved.key.clone()
            }
            None => {
                if settings.servers.len() >= SERVER_LIMIT {
                    let current = settings.current.clone();
                    if let Some(index) = settings.servers.iter().position(|saved| Some(&saved.key) != current.as_ref()) {
                        dropped = Some(settings.servers.remove(index).key);
                    }
                }
                let key = settings::new_key();
                settings.servers.push(SavedServer { key: key.clone(), origin: origin.clone(), id, ..SavedServer::default() });
                key
            }
        };
        settings.current = Some(key);
        settings::save(&state.data_dir, &settings).map_err(|_| storage())?;
        dropped
    };
    if let Some(key) = dropped {
        session::forget_token_of(&app, &key);
    }
    session::start_realtime(&app);
    notify(&app);
    Ok(origin)
}

#[tauri::command]
pub fn server_switch(app: AppHandle, key: String) -> Result<String, ApiError> {
    let state = app.state::<AppState>();
    let origin = {
        let mut settings = state.settings.lock().map_err(|_| storage())?;
        let origin = settings.find(&key).map(|saved| saved.origin.clone()).ok_or_else(|| ApiError::new(0, "no-server"))?;
        settings.current = Some(key);
        settings::save(&state.data_dir, &settings).map_err(|_| storage())?;
        origin
    };
    session::start_realtime(&app);
    notify(&app);
    Ok(origin)
}

#[tauri::command]
pub async fn server_remove(app: AppHandle, key: String) -> Result<(), ApiError> {
    let state = app.state::<AppState>();
    let is_current = state.current_key().as_deref() == Some(key.as_str());
    let origin = state.settings.lock().map_err(|_| storage())?.find(&key).map(|saved| saved.origin.clone());
    if let (Some(origin), Some(token)) = (origin, session::token_for(&app, &key)) {
        let _ = api::send(&origin, Method::POST, "/sessions/sign-out", Some(&token), None).await;
    }
    session::forget_token_of(&app, &key);
    {
        let mut settings = state.settings.lock().map_err(|_| storage())?;
        settings.servers.retain(|saved| saved.key != key);
        if settings.current.as_deref() == Some(key.as_str()) {
            settings.current = None;
        }
        settings::save(&state.data_dir, &settings).map_err(|_| storage())?;
    }
    if is_current {
        session::start_realtime(&app);
    }
    notify(&app);
    Ok(())
}

#[tauri::command]
pub async fn server_find() -> Vec<FoundServer> {
    discovery::browse().await
}

#[tauri::command]
pub async fn server_locate(app: AppHandle) -> Option<String> {
    discovery::locate(&app).await
}