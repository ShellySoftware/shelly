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
        self.settings.lock().ok()?.server.clone()
    }

    pub fn language(&self) -> Language {
        Language::stored(self.settings.lock().ok().and_then(|settings| settings.language.clone()).as_deref())
    }
}

pub fn token(app: &AppHandle) -> Option<String> {
    TOKEN.load(&app.state::<AppState>().data_dir)
}

pub fn store_token(app: &AppHandle, token: &str) -> Result<(), String> {
    TOKEN.store(&app.state::<AppState>().data_dir, token)?;
    start_realtime(app);
    Ok(())
}

pub fn forget_token(app: &AppHandle) {
    TOKEN.delete(&app.state::<AppState>().data_dir);
    app.state::<Realtime>().stop(app);
}

pub fn start_realtime(app: &AppHandle) {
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