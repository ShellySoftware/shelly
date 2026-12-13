use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager};

use crate::application::locale::Language;
use crate::application::secret::DeviceSecret;
use crate::application::settings::{self, Settings};
use crate::backend::realtime::Realtime;
use crate::backend::server;

pub const ENDED_EVENT: &str = "session:ended";

static TOKEN: DeviceSecret = DeviceSecret::new("session-token", "session");
static IS_GUEST: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

pub fn become_guest() {
    IS_GUEST.store(true, std::sync::atomic::Ordering::Relaxed);
}

pub fn is_guest() -> bool {
    IS_GUEST.load(std::sync::atomic::Ordering::Relaxed)
}

pub struct AppState {
    pub data_dir: PathBuf,
    pub settings: Mutex<Settings>
}

impl AppState {
    pub fn open(data_dir: PathBuf) -> Self {
        let settings = settings::load(&data_dir);
        Self { data_dir, settings: Mutex::new(settings) }
    }

    pub fn origin(&self) -> Option<String> {
        Some(self.settings.lock().ok()?.current()?.origin.clone())
    }

    pub fn current_key(&self) -> Option<String> {
        self.settings.lock().ok()?.current.clone()
    }

    pub fn language(&self) -> Language {
        Language::stored(self.settings.lock().ok().and_then(|settings| settings.language.clone()).as_deref())
    }
}

fn tokens(app: &AppHandle) -> HashMap<String, String> {
    let state = app.state::<AppState>();
    let Some(text) = TOKEN.load(&state.data_dir) else {
        return HashMap::new();
    };
    if let Ok(tokens) = serde_json::from_str::<HashMap<String, String>>(&text) {
        return tokens;
    }
    state.current_key().map(|key| HashMap::from([(key, text)])).unwrap_or_default()
}

fn save_tokens(app: &AppHandle, tokens: &HashMap<String, String>) -> Result<(), String> {
    if is_guest() {
        return Ok(());
    }
    let data_dir = &app.state::<AppState>().data_dir;
    if tokens.is_empty() {
        TOKEN.delete(data_dir);
        return Ok(());
    }
    TOKEN.store(data_dir, &serde_json::to_string(tokens).map_err(|error| error.to_string())?)
}

pub fn token(app: &AppHandle) -> Option<String> {
    let key = app.state::<AppState>().current_key()?;
    tokens(app).remove(&key)
}

pub fn token_for(app: &AppHandle, key: &str) -> Option<String> {
    tokens(app).remove(key)
}

pub fn signed_in_keys(app: &AppHandle) -> Vec<String> {
    tokens(app).into_keys().collect()
}

pub fn store_token(app: &AppHandle, token: &str) -> Result<(), String> {
    let key = app.state::<AppState>().current_key().ok_or("no server")?;
    let mut all = tokens(app);
    all.insert(key, token.to_string());
    save_tokens(app, &all)?;
    start_realtime(app);
    Ok(())
}

pub fn forget_token_of(app: &AppHandle, key: &str) {
    let mut all = tokens(app);
    if all.remove(key).is_some() {
        let _ = save_tokens(app, &all);
    }
}

pub fn forget_token(app: &AppHandle) {
    if let Some(key) = app.state::<AppState>().current_key() {
        forget_token_of(app, &key);
    }
    app.state::<Realtime>().stop(app);
}

pub fn start_realtime(app: &AppHandle) {
    if is_guest() {
        return;
    }
    let state = app.state::<AppState>();
    let url = state.origin().and_then(|origin| server::normalize(&origin));
    match (url, token(app)) {
        (Some(url), Some(token)) => app.state::<Realtime>().start(app.clone(), server::socket_url(&url), token),
        _ => app.state::<Realtime>().stop(app)
    }
}

pub fn end(app: &AppHandle, reason: &str) {
    forget_token(app);
    let _ = app.emit(ENDED_EVENT, reason.to_string());
}

pub fn end_for(app: &AppHandle, origin: &str, reason: &str) {
    if app.state::<AppState>().origin().as_deref() == Some(origin) {
        end(app, reason);
    }
}