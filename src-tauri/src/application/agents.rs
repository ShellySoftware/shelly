use std::fs;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::PathBuf;
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::{json, Map, Value};
use tauri::{AppHandle, Emitter, Manager};

use crate::application::session::AppState;
use crate::application::settings;

const CHANGED_EVENT: &str = "agents:changed";
const STATE_EVENT: &str = "agents:state";
const BODY_LIMIT: usize = 256 * 1024;
const HEAD_LIMIT: usize = 8 * 1024;
const READ_TIMEOUT: Duration = Duration::from_secs(2);
const TICK: Duration = Duration::from_secs(2);
const DONE_KEPT_MS: u64 = 10_000;
const STALE_MS: u64 = 20 * 60 * 1000;
const DETAIL_LIMIT: usize = 80;
const FILE_NAME: &str = "agents.json";
const CLAUDE_EVENTS: [&str; 6] = ["UserPromptSubmit", "PreToolUse", "PostToolUse", "Notification", "Stop", "SessionEnd"];
const TOOL_EVENTS: [&str; 2] = ["PreToolUse", "PostToolUse"];

#[derive(Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Agent {
    pub key: String,
    pub agent: &'static str,
    pub project: Option<String>,
    pub state: &'static str,
    pub tool: Option<String>,
    pub detail: Option<String>,
    pub started_at: u64,
    pub updated_at: u64
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Hookup {
    pub is_available: bool,
    pub is_enabled: bool
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentsState {
    pub claude: Hookup,
    pub codex: Hookup,
    pub has_sounds: bool
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredAgent {
    key: String,
    agent: String,
    project: Option<String>,
    state: String,
    tool: Option<String>,
    detail: Option<String>,
    started_at: u64,
    updated_at: u64
}

static AGENTS: Mutex<Vec<Agent>> = Mutex::new(Vec::new());
static STORE: Mutex<Option<PathBuf>> = Mutex::new(None);

fn save(agents: &[Agent]) {
    let Some(file) = STORE.lock().ok().and_then(|store| store.clone()) else { return };
    if let Ok(text) = serde_json::to_string(agents) {
        let _ = fs::write(file, text);
    }
}

fn load(file: &PathBuf) -> Vec<Agent> {
    let at = now();
    let Ok(text) = fs::read_to_string(file) else { return Vec::new() };
    let stored: Vec<StoredAgent> = serde_json::from_str(&text).unwrap_or_default();
    stored
        .into_iter()
        .filter(|item| item.state != "done" && at.saturating_sub(item.updated_at) < STALE_MS)
        .filter_map(|item| {
            let agent = match item.agent.as_str() {
                "claude" => "claude",
                "codex" => "codex",
                _ => return None
            };
            let state = if item.state == "asking" { "asking" } else { "working" };
            Some(Agent { key: item.key, agent, project: item.project, state, tool: item.tool, detail: item.detail, started_at: item.started_at, updated_at: item.updated_at })
        })
        .collect()
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|time| time.as_millis() as u64).unwrap_or(0)
}

fn token(app: &AppHandle) -> String {
    let state = app.state::<AppState>();
    let Ok(mut stored) = state.settings.lock() else { return String::new() };
    if let Some(token) = stored.agents_token.clone() {
        return token;
    }
    let token = format!("{}{}", settings::new_key(), settings::new_key());
    stored.agents_token = Some(token.clone());
    let _ = settings::save(&state.data_dir, &stored);
    token
}

fn has_sounds(app: &AppHandle) -> bool {
    let state = app.state::<AppState>();
    let stored = state.settings.lock().map(|settings| settings.agent_sounds).unwrap_or(None);
    stored.unwrap_or(true)
}

pub fn set_sounds(app: &AppHandle, is_enabled: bool) -> Result<AgentsState, String> {
    {
        let state = app.state::<AppState>();
        let mut stored = state.settings.lock().map_err(|_| "storage".to_string())?;
        stored.agent_sounds = Some(is_enabled);
        settings::save(&state.data_dir, &stored)?;
    }
    let current = state(app);
    let _ = app.emit(STATE_EVENT, current);
    Ok(current)
}

fn shorten(text: &str) -> String {
    let line = text.lines().next().unwrap_or_default().trim();
    if line.chars().count() <= DETAIL_LIMIT {
        return line.to_string();
    }
    let mut kept: String = line.chars().take(DETAIL_LIMIT - 1).collect();
    kept.push('…');
    kept
}

fn file_name(path: &str) -> String {
    path.rsplit(['/', '\\']).find(|part| !part.is_empty()).unwrap_or(path).to_string()
}

fn detail_of(input: &Value) -> Option<String> {
    let text = |key: &str| input.get(key).and_then(Value::as_str);
    if let Some(path) = text("file_path").or_else(|| text("notebook_path")).or_else(|| text("path")) {
        return Some(shorten(&file_name(path)));
    }
    text("command").or_else(|| text("pattern")).or_else(|| text("query")).or_else(|| text("url")).or_else(|| text("description")).map(shorten)
}

fn emit(app: &AppHandle) {
    let list = AGENTS.lock().map(|agents| agents.clone()).unwrap_or_default();
    save(&list);
    let _ = app.emit(CHANGED_EVENT, list);
}

pub fn list() -> Vec<Agent> {
    AGENTS.lock().map(|agents| agents.clone()).unwrap_or_default()
}

fn upsert(key: &str, agent: &'static str, change: impl FnOnce(&mut Agent)) {
    let Ok(mut agents) = AGENTS.lock() else { return };
    let at = now();
    let index = match agents.iter().position(|item| item.key == key) {
        Some(index) => index,
        None => {
            agents.push(Agent { key: key.to_string(), agent, project: None, state: "working", tool: None, detail: None, started_at: at, updated_at: at });
            agents.len() - 1
        }
    };
    let item = &mut agents[index];
    change(item);
    item.updated_at = at;
}

fn project_of(event: &Value) -> Option<String> {
    event.get("cwd").and_then(Value::as_str).map(file_name).filter(|name| !name.is_empty())
}

fn on_claude(event: &Value) {
    let Some(session) = event.get("session_id").and_then(Value::as_str) else { return };
    let key = format!("claude:{}", shorten(session));
    let name = event.get("hook_event_name").and_then(Value::as_str).unwrap_or_default();
    let project = project_of(event);
    if name == "SessionEnd" {
        if let Ok(mut agents) = AGENTS.lock() {
            agents.retain(|item| item.key != key);
        }
        return;
    }
    if name == "Notification" {
        let message = event.get("message").and_then(Value::as_str).unwrap_or_default().to_lowercase();
        let kind = event.get("notification_type").and_then(Value::as_str).unwrap_or_default();
        let is_permission = kind == "permission_prompt" || message.contains("permission");
        let is_idle = kind == "idle_prompt" || message.contains("waiting for your input");
        let Ok(mut agents) = AGENTS.lock() else { return };
        let Some(item) = agents.iter_mut().find(|item| item.key == key) else { return };
        if is_idle {
            if item.state != "done" {
                item.state = "done";
                item.tool = None;
                item.detail = None;
                item.updated_at = now();
            }
            return;
        }
        if item.state != "working" {
            return;
        }
        item.state = "asking";
        if !is_permission {
            item.tool = None;
            item.detail = None;
        }
        item.updated_at = now();
        return;
    }
    upsert(&key, "claude", |item| {
        if project.is_some() {
            item.project = project;
        }
        match name {
            "UserPromptSubmit" => {
                if item.state == "done" {
                    item.started_at = now();
                }
                item.state = "working";
                item.tool = None;
                item.detail = None;
            }
            "PreToolUse" => {
                item.state = "working";
                item.tool = event.get("tool_name").and_then(Value::as_str).map(shorten);
                item.detail = event.get("tool_input").and_then(detail_of);
            }
            "PostToolUse" => {
                if item.state == "asking" {
                    item.state = "working";
                }
            }
            "Stop" => {
                item.state = "done";
                item.tool = None;
                item.detail = None;
            }
            _ => {}
        }
    });
}

fn on_codex(event: &Value) {
    let kind = event.get("type").and_then(Value::as_str).unwrap_or_default();
    if kind != "agent-turn-complete" {
        return;
    }
    let project = project_of(event);
    let thread = event.get("thread-id").or_else(|| event.get("session-id")).and_then(Value::as_str).map(shorten).unwrap_or_else(|| "main".to_string());
    upsert(&format!("codex:{thread}"), "codex", |item| {
        if project.is_some() {
            item.project = project;
        }
        item.state = "done";
        item.tool = None;
        item.detail = event.get("last-assistant-message").and_then(Value::as_str).map(shorten);
    });
}

fn answer(stream: &mut TcpStream, status: &str) {
    let _ = stream.write_all(format!("HTTP/1.1 {status}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").as_bytes());
}

fn handle(app: &AppHandle, token: &str, mut stream: TcpStream) {
    let _ = stream.set_read_timeout(Some(READ_TIMEOUT));
    let mut buffer: Vec<u8> = Vec::new();
    let mut chunk = [0u8; 4096];
    let head_end = loop {
        if let Some(index) = buffer.windows(4).position(|window| window == b"\r\n\r\n") {
            break index + 4;
        }
        if buffer.len() > HEAD_LIMIT {
            return answer(&mut stream, "431 Request Header Fields Too Large");
        }
        match stream.read(&mut chunk) {
            Ok(0) | Err(_) => return,
            Ok(count) => buffer.extend_from_slice(&chunk[..count])
        }
    };
    let head = String::from_utf8_lossy(&buffer[..head_end]).to_string();
    let mut lines = head.lines();
    let request = lines.next().unwrap_or_default();
    let mut parts = request.split_whitespace();
    let (method, path) = (parts.next().unwrap_or_default(), parts.next().unwrap_or_default());
    let length = lines
        .filter_map(|line| line.split_once(':'))
        .find(|(name, _)| name.trim().eq_ignore_ascii_case("content-length"))
        .and_then(|(_, value)| value.trim().parse::<usize>().ok())
        .unwrap_or(0);
    let agent = path.strip_prefix(&format!("/agents/{token}/"));
    let Some(agent) = agent.filter(|_| method == "POST" && !token.is_empty()) else {
        return answer(&mut stream, "404 Not Found");
    };
    if length > BODY_LIMIT {
        return answer(&mut stream, "413 Payload Too Large");
    }
    let mut body = buffer[head_end..].to_vec();
    while body.len() < length {
        match stream.read(&mut chunk) {
            Ok(0) | Err(_) => break,
            Ok(count) => body.extend_from_slice(&chunk[..count])
        }
    }
    let Ok(event) = serde_json::from_slice::<Value>(&body) else {
        return answer(&mut stream, "400 Bad Request");
    };
    if agent == "bridge" {
        let project = event.get("project").and_then(Value::as_str).filter(|id| crate::backend::pages::is_project_id(id)).unwrap_or_default();
        let messages = if project.is_empty() { Vec::new() } else { crate::application::bridge::take(project) };
        let text = Value::Array(messages).to_string();
        let _ = stream.write_all(format!("HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{text}", text.len()).as_bytes());
        return;
    }
    answer(&mut stream, "204 No Content");
    if agent == "media" {
        let owner = event.get("owner").and_then(Value::as_str).unwrap_or_default().to_string();
        let project = event.get("project").and_then(Value::as_str).unwrap_or_default().to_string();
        let media = event.get("media").cloned().and_then(|value| serde_json::from_value(value).ok());
        crate::commands::media::accept(app, owner, project, media);
        return;
    }
    match agent {
        "claude" => on_claude(&event),
        "codex" => on_codex(&event),
        _ => return
    }
    emit(app);
}

fn prune(app: &AppHandle) {
    let at = now();
    let is_changed = {
        let Ok(mut agents) = AGENTS.lock() else { return };
        let before = agents.len();
        agents.retain(|item| {
            let age = at.saturating_sub(item.updated_at);
            !(item.state == "done" && age > DONE_KEPT_MS) && age < STALE_MS
        });
        agents.len() != before
    };
    if is_changed {
        emit(app);
    }
}

pub fn setup(app: &AppHandle) {
    let file = app.state::<AppState>().data_dir.join(FILE_NAME);
    if let Ok(mut agents) = AGENTS.lock() {
        *agents = load(&file);
    }
    if let Ok(mut store) = STORE.lock() {
        *store = Some(file);
    }
    let token = token(app);
    let listener = match TcpListener::bind(("127.0.0.1", crate::application::bridge::PORT)) {
        Ok(listener) => listener,
        Err(_) => return
    };
    let server = app.clone();
    thread::spawn(move || {
        for stream in listener.incoming().flatten() {
            let app = server.clone();
            let token = token.clone();
            thread::spawn(move || handle(&app, &token, stream));
        }
    });
    let ticker = app.clone();
    thread::spawn(move || loop {
        thread::sleep(TICK);
        prune(&ticker);
    });
}

fn home() -> Option<PathBuf> {
    std::env::var_os(if cfg!(windows) { "USERPROFILE" } else { "HOME" }).map(PathBuf::from)
}

fn claude_dir() -> Option<PathBuf> {
    std::env::var_os("CLAUDE_CONFIG_DIR").map(PathBuf::from).or_else(|| home().map(|home| home.join(".claude")))
}

fn codex_dir() -> Option<PathBuf> {
    std::env::var_os("CODEX_HOME").map(PathBuf::from).or_else(|| home().map(|home| home.join(".codex")))
}

fn endpoint(token: &str, agent: &str) -> String {
    format!("http://127.0.0.1:{}/agents/{token}/{agent}", crate::application::bridge::PORT)
}

fn marker() -> String {
    format!("127.0.0.1:{}/agents/", crate::application::bridge::PORT)
}

fn claude_command(token: &str) -> String {
    format!("curl -s -m 1 -X POST --data-binary @- {} || exit 0", endpoint(token, "claude"))
}

fn is_ours(entry: &Value) -> bool {
    entry.get("hooks").and_then(Value::as_array).is_some_and(|hooks| hooks.iter().any(|hook| hook.get("command").and_then(Value::as_str).is_some_and(|command| command.contains(&marker()))))
}

fn read_claude() -> Option<(PathBuf, Value)> {
    let dir = claude_dir()?;
    let file = dir.join("settings.json");
    let value = match fs::read_to_string(&file) {
        Ok(text) => serde_json::from_str::<Value>(&text).ok()?,
        Err(_) => json!({})
    };
    Some((file, value))
}

fn claude_state() -> Hookup {
    let is_available = claude_dir().is_some_and(|dir| dir.is_dir());
    let is_enabled = read_claude().is_some_and(|(_, value)| {
        value.get("hooks").and_then(Value::as_object).is_some_and(|hooks| hooks.values().filter_map(Value::as_array).any(|entries| entries.iter().any(is_ours)))
    });
    Hookup { is_available, is_enabled }
}

fn set_claude(token: &str, is_enabled: bool) -> Result<(), String> {
    let (file, mut value) = read_claude().ok_or_else(|| "agent-config".to_string())?;
    let root = value.as_object_mut().ok_or_else(|| "agent-config".to_string())?;
    let hooks = root.entry("hooks").or_insert_with(|| Value::Object(Map::new()));
    let hooks = hooks.as_object_mut().ok_or_else(|| "agent-config".to_string())?;
    for event in CLAUDE_EVENTS {
        let entries = hooks.entry(event).or_insert_with(|| Value::Array(Vec::new()));
        let Some(entries) = entries.as_array_mut() else { continue };
        entries.retain(|entry| !is_ours(entry));
        if is_enabled {
            let mut entry = Map::new();
            if TOOL_EVENTS.contains(&event) {
                entry.insert("matcher".to_string(), json!("*"));
            }
            entry.insert("hooks".to_string(), json!([{ "type": "command", "command": claude_command(token), "timeout": 2 }]));
            entries.push(Value::Object(entry));
        }
    }
    hooks.retain(|_, entries| entries.as_array().is_none_or(|list| !list.is_empty()));
    if hooks.is_empty() {
        root.remove("hooks");
    }
    if let Some(dir) = file.parent() {
        fs::create_dir_all(dir).map_err(|_| "agent-config".to_string())?;
    }
    let text = serde_json::to_string_pretty(&value).map_err(|_| "agent-config".to_string())?;
    fs::write(&file, text).map_err(|_| "agent-config".to_string())
}

fn codex_line(token: &str) -> String {
    format!(r#"notify = ["curl", "-s", "-m", "1", "-X", "POST", "{}", "--data-binary"]"#, endpoint(token, "codex"))
}

fn codex_file() -> Option<PathBuf> {
    codex_dir().map(|dir| dir.join("config.toml"))
}

fn is_top_notify(line: &str) -> bool {
    line.trim_start().starts_with("notify") && line.trim_start()["notify".len()..].trim_start().starts_with('=')
}

fn codex_state() -> Hookup {
    let is_available = codex_dir().is_some_and(|dir| dir.is_dir());
    let is_enabled = codex_file().and_then(|file| fs::read_to_string(file).ok()).is_some_and(|text| text.lines().any(|line| is_top_notify(line) && line.contains(&marker())));
    Hookup { is_available, is_enabled }
}

fn set_codex(token: &str, is_enabled: bool) -> Result<(), String> {
    let file = codex_file().ok_or_else(|| "agent-config".to_string())?;
    let text = fs::read_to_string(&file).unwrap_or_default();
    let mut lines: Vec<String> = text.lines().filter(|line| !(is_top_notify(line) && line.contains(&marker()))).map(str::to_string).collect();
    if is_enabled {
        let first_table = lines.iter().position(|line| line.trim_start().starts_with('[')).unwrap_or(lines.len());
        if lines[..first_table].iter().any(|line| is_top_notify(line)) {
            return Err("codex-notify-taken".to_string());
        }
        lines.insert(0, codex_line(token));
    }
    if let Some(dir) = file.parent() {
        fs::create_dir_all(dir).map_err(|_| "agent-config".to_string())?;
    }
    fs::write(&file, lines.join("\n") + "\n").map_err(|_| "agent-config".to_string())
}

pub fn state(app: &AppHandle) -> AgentsState {
    AgentsState { claude: claude_state(), codex: codex_state(), has_sounds: has_sounds(app) }
}

pub fn set(app: &AppHandle, agent: &str, is_enabled: bool) -> Result<AgentsState, String> {
    let token = token(app);
    match agent {
        "claude" => set_claude(&token, is_enabled)?,
        "codex" => set_codex(&token, is_enabled)?,
        _ => return Err("invalid-input".to_string())
    }
    let current = state(app);
    let _ = app.emit(STATE_EVENT, current);
    Ok(current)
}