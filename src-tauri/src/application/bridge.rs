use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::sync::{Condvar, Mutex};
use std::thread;
use std::time::{Duration, Instant};

use serde_json::{json, Value};
use tauri::{AppHandle, Emitter, Manager};

use crate::application::media::ShellyMedia;
use crate::application::session::AppState;
use crate::application::settings;

pub const PORT: u16 = 47_816;
const WAIT: Duration = Duration::from_secs(25);
const LISTENED: Duration = Duration::from_secs(60);
const RETRY: Duration = Duration::from_secs(2);
const CONNECT: Duration = Duration::from_millis(400);
const MAILBOX_LIMIT: usize = 200;
const REPLY_LIMIT: usize = 4 * 1024 * 1024;

struct Mailbox {
    project: String,
    messages: Vec<Value>,
    listened_at: Instant
}

static MAILBOXES: Mutex<Vec<Mailbox>> = Mutex::new(Vec::new());
static ARRIVED: Condvar = Condvar::new();

pub fn push(project: &str, message: Value) {
    let Ok(mut boxes) = MAILBOXES.lock() else { return };
    boxes.retain(|mailbox| mailbox.listened_at.elapsed() < LISTENED);
    let Some(mailbox) = boxes.iter_mut().find(|mailbox| mailbox.project == project) else { return };
    if mailbox.messages.len() < MAILBOX_LIMIT {
        mailbox.messages.push(message);
    }
    ARRIVED.notify_all();
}

pub fn take(project: &str) -> Vec<Value> {
    let deadline = Instant::now() + WAIT;
    let Ok(mut boxes) = MAILBOXES.lock() else { return Vec::new() };
    loop {
        let mailbox = match boxes.iter().position(|mailbox| mailbox.project == project) {
            Some(index) => &mut boxes[index],
            None => {
                boxes.push(Mailbox { project: project.to_string(), messages: Vec::new(), listened_at: Instant::now() });
                boxes.last_mut().expect("a mailbox")
            }
        };
        mailbox.listened_at = Instant::now();
        if !mailbox.messages.is_empty() {
            return std::mem::take(&mut mailbox.messages);
        }
        let left = deadline.saturating_duration_since(Instant::now());
        if left.is_zero() {
            return Vec::new();
        }
        let Ok((next, _)) = ARRIVED.wait_timeout(boxes, left) else { return Vec::new() };
        boxes = next;
    }
}

fn token(app: &AppHandle) -> Option<String> {
    settings::load(&app.state::<AppState>().data_dir).agents_token
}

fn address() -> SocketAddr {
    SocketAddr::from(([127, 0, 0, 1], PORT))
}

pub fn is_main_running() -> bool {
    TcpStream::connect_timeout(&address(), CONNECT).is_ok()
}

fn post(token: &str, path: &str, body: &Value, wait: Duration) -> Option<Value> {
    let mut stream = TcpStream::connect_timeout(&address(), CONNECT).ok()?;
    stream.set_read_timeout(Some(wait)).ok()?;
    let body = body.to_string();
    let request = format!("POST /agents/{token}/{path} HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len());
    stream.write_all(request.as_bytes()).ok()?;
    let mut reply = Vec::new();
    let mut chunk = [0u8; 8192];
    loop {
        match stream.read(&mut chunk) {
            Ok(0) => break,
            Ok(count) if reply.len() + count <= REPLY_LIMIT => reply.extend_from_slice(&chunk[..count]),
            _ => return None
        }
    }
    let text = String::from_utf8_lossy(&reply);
    let (head, rest) = text.split_once("\r\n\r\n")?;
    if !head.starts_with("HTTP/1.1 2") {
        return None;
    }
    serde_json::from_str(rest).ok().or(Some(Value::Null))
}

pub fn forward_media(app: &AppHandle, owner: &str, project: &str, media: Option<&ShellyMedia>) {
    let Some(token) = token(app) else { return };
    let body = json!({ "owner": owner, "project": project, "media": media });
    thread::spawn(move || {
        let _ = post(&token, "media", &body, RETRY);
    });
}

pub fn owner_of(project: &str) -> String {
    format!("window:{project}")
}

pub fn clear_media(app: &AppHandle, project: &str) {
    if let Some(token) = token(app) {
        let _ = post(&token, "media", &json!({ "owner": owner_of(project), "project": project, "media": null }), RETRY);
    }
}

pub fn listen(app: &AppHandle, project: &str) {
    let app = app.clone();
    let project = project.to_string();
    thread::spawn(move || loop {
        let Some(token) = token(&app) else {
            thread::sleep(RETRY);
            continue;
        };
        match post(&token, "bridge", &json!({ "project": project }), WAIT + RETRY) {
            Some(Value::Array(messages)) => {
                for message in messages {
                    match message.get("type").and_then(Value::as_str) {
                        Some("media") => {
                            let _ = app.emit("media:control", json!({ "project": project, "action": message.get("action") }));
                        }
                        Some("realtime") => {
                            let _ = app.emit(crate::backend::realtime::MESSAGE_EVENT, message.get("event"));
                        }
                        _ => {}
                    }
                }
            }
            _ => thread::sleep(RETRY)
        }
    });
}