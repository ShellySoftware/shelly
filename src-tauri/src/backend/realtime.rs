use futures_util::{SinkExt, StreamExt};
use serde_json::{json, Value};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, PoisonError};
use std::time::Duration;
use tauri::async_runtime::JoinHandle;
use tauri::{AppHandle, Emitter, Manager};
use tokio_tungstenite::tungstenite::Message;

use crate::application::generation::Generation;
use crate::application::{notifier, session};
use crate::backend::discovery;

pub const STATE_EVENT: &str = "realtime:state";
pub const MESSAGE_EVENT: &str = "realtime:event";
const CLOSE_UNAUTHORIZED: u16 = 4001;
const CLOSE_REPLACED: u16 = 4002;
const SILENCE_LIMIT: Duration = Duration::from_secs(75);
const CONNECT_LIMIT: Duration = Duration::from_secs(15);
const MAX_DELAY: Duration = Duration::from_secs(30);
const LOCATE_AFTER: u32 = 3;
const LOCATE_EVERY: u32 = 10;

#[derive(Default)]
pub struct Realtime {
    task: Mutex<Option<JoinHandle<()>>>,
    generation: Generation,
    is_connected: AtomicBool
}

enum Outcome {
    Lost,
    Replaced,
    Ended(String)
}

impl Realtime {
    pub fn start(&self, app: AppHandle, socket_url: String, token: String) {
        let generation = self.generation.next();
        self.set_connected(&app, false);
        let handle = tauri::async_runtime::spawn(run(app, socket_url, token, generation));
        if let Some(previous) = self.task.lock().unwrap_or_else(PoisonError::into_inner).replace(handle) {
            previous.abort();
        }
    }

    pub fn stop(&self, app: &AppHandle) {
        self.generation.next();
        if let Some(handle) = self.task.lock().unwrap_or_else(PoisonError::into_inner).take() {
            handle.abort();
        }
        self.set_connected(app, false);
    }

    pub fn is_connected(&self) -> bool {
        self.is_connected.load(Ordering::Relaxed)
    }

    fn set_connected(&self, app: &AppHandle, value: bool) {
        if self.is_connected.swap(value, Ordering::Relaxed) != value {
            let _ = app.emit(STATE_EVENT, value);
        }
    }
}

async fn run(app: AppHandle, socket_url: String, token: String, generation: u64) {
    let mut delay = Duration::from_secs(1);
    let mut failures: u32 = 0;
    loop {
        let on_connected = || {
            let realtime = app.state::<Realtime>();
            realtime.generation.if_current(generation, || {
                realtime.set_connected(&app, true);
                notifier::remember_current(&app);
                discovery::remember(&app);
            });
        };
        let on_event = |value: Value| {
            let realtime = app.state::<Realtime>();
            realtime.generation.if_current(generation, || {
                if value.get("event").and_then(Value::as_str) == Some("notifications:updated") {
                    notifier::on_updated(&app);
                }
                if let Some(project) = value.get("data").and_then(|data| data.get("project")).and_then(Value::as_str) {
                    crate::application::bridge::push(project, serde_json::json!({ "type": "realtime", "event": value }));
                }
                let _ = app.emit(MESSAGE_EVENT, value);
            });
        };
        let (outcome, was_connected) = connect(&socket_url, &token, on_connected, on_event).await;
        let realtime = app.state::<Realtime>();
        if realtime.generation.if_current(generation, || realtime.set_connected(&app, false)).is_none() {
            return;
        }
        match outcome {
            Outcome::Ended(reason) => {
                session::end(&app, &reason);
                return;
            }
            Outcome::Replaced => return,
            Outcome::Lost => {}
        }
        if was_connected {
            delay = Duration::from_secs(1);
            failures = 0;
        }
        failures += 1;
        if failures == LOCATE_AFTER || (failures > LOCATE_AFTER && (failures - LOCATE_AFTER) % LOCATE_EVERY == 0) {
            let app = app.clone();
            tauri::async_runtime::spawn(async move {
                discovery::locate(&app).await;
            });
        }
        tokio::time::sleep(delay).await;
        delay = (delay * 2).min(MAX_DELAY);
    }
}

async fn connect(socket_url: &str, token: &str, on_connected: impl Fn(), on_event: impl Fn(Value)) -> (Outcome, bool) {
    let Ok(Ok((mut stream, _))) = tokio::time::timeout(CONNECT_LIMIT, tokio_tungstenite::connect_async(socket_url)).await else {
        return (Outcome::Lost, false);
    };
    let auth = json!({ "event": "auth", "data": { "token": token } }).to_string();
    if stream.send(Message::Text(auth.into())).await.is_err() {
        return (Outcome::Lost, false);
    }
    let mut is_ready = false;
    let mut revoked_reason: Option<String> = None;
    loop {
        let message = match tokio::time::timeout(SILENCE_LIMIT, stream.next()).await {
            Ok(Some(Ok(message))) => message,
            _ => return (Outcome::Lost, is_ready)
        };
        match message {
            Message::Text(text) => {
                let Ok(value) = serde_json::from_str::<Value>(&text) else { continue };
                match value.get("event").and_then(Value::as_str) {
                    Some("ready") => {
                        is_ready = true;
                        on_connected();
                    }
                    Some("heartbeat") => {}
                    Some("session:revoked") => {
                        revoked_reason = value.pointer("/data/reason").and_then(Value::as_str).map(str::to_string);
                    }
                    _ => on_event(value)
                }
            }
            Message::Ping(payload) => {
                let _ = stream.send(Message::Pong(payload)).await;
            }
            Message::Close(frame) => {
                let outcome = match frame.map(|frame| u16::from(frame.code)) {
                    Some(CLOSE_UNAUTHORIZED) => Outcome::Ended(revoked_reason.unwrap_or_else(|| "unauthorized".to_string())),
                    Some(CLOSE_REPLACED) => Outcome::Replaced,
                    _ => Outcome::Lost
                };
                return (outcome, is_ready);
            }
            _ => {}
        }
    }
}