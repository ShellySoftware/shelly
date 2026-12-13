use russh::client::{self, Handle};
use russh::keys::{HashAlg, PublicKeyOrCertificate};
use russh::ChannelMsg;
use serde::Serialize;
use serde_json::{json, Map, Value};
use std::collections::VecDeque;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Duration;

use crate::backend::api::ApiError;

const SSH_PORT: u16 = 22;
const CONNECT_TIMEOUT: Duration = Duration::from_secs(10);
const KEEPALIVE: Duration = Duration::from_secs(20);
const LOG_LINES: usize = 60;
const UPLOAD: &str = r#"rm -rf "$HOME/.shelly-install" && mkdir -p "$HOME/.shelly-install" && tar -xzf - -C "$HOME/.shelly-install" && sed -i 's/\r$//' "$HOME/.shelly-install/scripts/"*.sh"#;

static IS_INSTALLING: AtomicBool = AtomicBool::new(false);

pub struct Target {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub password: String,
    pub fingerprint: Option<String>,
    pub with_zfs: bool
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Installed {
    pub address: String,
    pub setup_key: Option<String>
}

struct Checker {
    expected: Option<String>,
    seen: Arc<Mutex<Option<String>>>
}

impl client::Handler for Checker {
    type Error = russh::Error;

    async fn check_server_key(&mut self, key: &PublicKeyOrCertificate) -> Result<bool, Self::Error> {
        let fingerprint = key.public_key().fingerprint(HashAlg::Sha256).to_string();
        *self.seen.lock().unwrap_or_else(PoisonError::into_inner) = Some(fingerprint.clone());
        Ok(self.expected.as_deref() == Some(fingerprint.as_str()))
    }
}

pub(crate) fn error(code: &str, details: Value) -> ApiError {
    let mut error = ApiError::new(0, code);
    if let Value::Object(map) = details {
        error.details = map;
    }
    error
}

pub fn split_host(input: &str) -> Option<(String, u16)> {
    let input = input.trim().trim_start_matches("ssh://").trim_end_matches('/');
    let input = input.rsplit_once('@').map_or(input, |(_, host)| host);
    let (host, port) = match input.rsplit_once(':') {
        Some((host, port)) if !host.contains(':') => (host, port.parse::<u16>().ok()?),
        _ => (input, SSH_PORT)
    };
    let is_plain = !host.is_empty() && host.len() <= 253 && host.chars().all(|char| char.is_ascii_alphanumeric() || ".-".contains(char));
    is_plain.then(|| (host.to_ascii_lowercase(), port))
}

pub(crate) fn strip_ansi(line: &str) -> String {
    let mut result = String::with_capacity(line.len());
    let mut chars = line.chars().peekable();
    while let Some(char) = chars.next() {
        if char == '\u{1b}' {
            if chars.peek() == Some(&'[') {
                chars.next();
                for next in chars.by_ref() {
                    if next.is_ascii_alphabetic() {
                        break;
                    }
                }
            }
            continue;
        }
        if char != '\r' {
            result.push(char);
        }
    }
    result
}

#[derive(Default)]
pub(crate) struct Lines {
    pub done: Option<(u16, Option<String>)>,
    pub failure: Option<String>,
    pub marker: Option<&'static str>
}

impl Lines {
    pub fn read(&mut self, line: &str, emit: &(dyn Fn(Value) + Sync)) {
        if let Some(step) = line.strip_prefix("@@step ") {
            emit(json!({ "step": step.trim() }));
        } else if let Some(rest) = line.strip_prefix("@@done ") {
            let mut parts = rest.split_whitespace();
            let port = parts.next().and_then(|port| port.parse::<u16>().ok());
            let key = parts.next().filter(|key| *key != "-" && key.len() <= 32).map(str::to_string);
            if let Some(port) = port {
                self.done = Some((port, key));
            }
        } else if let Some(message) = line.strip_prefix("@@fail ") {
            self.failure = Some(message.trim().chars().take(300).collect());
        } else if line.trim() == "@@sudo-denied" {
            self.marker = Some("sudo-denied");
        } else if line.trim() == "@@no-sudo" {
            self.marker = Some("no-sudo");
        } else if !line.trim().is_empty() && !line.starts_with('▸') {
            emit(json!({ "line": line.chars().take(300).collect::<String>() }));
        }
    }

    pub fn failed(self, log: Vec<String>) -> ApiError {
        let mut details = Map::new();
        details.insert("log".to_string(), json!(log));
        if let Some(message) = self.failure {
            details.insert("message".to_string(), json!(message));
        }
        error("install-failed", Value::Object(details))
    }
}

pub(crate) fn begin() -> Result<(), ApiError> {
    if IS_INSTALLING.swap(true, Ordering::SeqCst) {
        return Err(error("installing", json!({})));
    }
    Ok(())
}

pub(crate) fn end() {
    IS_INSTALLING.store(false, Ordering::SeqCst);
}

struct Output {
    status: Option<u32>,
    lines: VecDeque<String>
}

async fn run(handle: &Handle<Checker>, command: &str, input: &[u8], mut on_line: impl FnMut(&str)) -> Result<Output, russh::Error> {
    let mut channel = handle.channel_open_session().await?;
    channel.exec(true, command).await?;
    if !input.is_empty() {
        channel.data(input).await?;
    }
    channel.eof().await?;
    let mut output = Output { status: None, lines: VecDeque::new() };
    let mut pending: Vec<u8> = Vec::new();
    let mut take = |pending: &mut Vec<u8>, output: &mut Output, is_final: bool| {
        while let Some(index) = pending.iter().position(|byte| *byte == b'\n') {
            let raw: Vec<u8> = pending.drain(..=index).collect();
            let line = strip_ansi(String::from_utf8_lossy(&raw[..raw.len() - 1]).as_ref());
            on_line(&line);
            output.lines.push_back(line);
            if output.lines.len() > LOG_LINES {
                output.lines.pop_front();
            }
        }
        if is_final && !pending.is_empty() {
            let line = strip_ansi(String::from_utf8_lossy(pending).as_ref());
            pending.clear();
            on_line(&line);
            output.lines.push_back(line);
        }
    };
    while let Some(message) = channel.wait().await {
        match message {
            ChannelMsg::Data { data } | ChannelMsg::ExtendedData { data, .. } => {
                pending.extend_from_slice(&data);
                take(&mut pending, &mut output, false);
            }
            ChannelMsg::ExitStatus { exit_status } => output.status = Some(exit_status),
            _ => {}
        }
    }
    take(&mut pending, &mut output, true);
    Ok(output)
}

async fn open(target: &Target) -> Result<Handle<Checker>, ApiError> {
    let seen = Arc::new(Mutex::new(None));
    let checker = Checker { expected: target.fingerprint.clone(), seen: seen.clone() };
    let config = Arc::new(client::Config { keepalive_interval: Some(KEEPALIVE), inactivity_timeout: None, ..client::Config::default() });
    let connecting = client::connect(config, (target.host.as_str(), target.port), checker);
    let result = tokio::time::timeout(CONNECT_TIMEOUT, connecting).await.map_err(|_| error("ssh-unreachable", json!({})))?;
    let mut handle = match result {
        Ok(handle) => handle,
        Err(_) => {
            let fingerprint = seen.lock().unwrap_or_else(PoisonError::into_inner).clone();
            return Err(match (fingerprint, &target.fingerprint) {
                (Some(fingerprint), None) => error("confirm-host", json!({ "fingerprint": fingerprint })),
                (Some(fingerprint), Some(expected)) if &fingerprint != expected => error("host-changed", json!({ "fingerprint": fingerprint })),
                _ => error("ssh-unreachable", json!({}))
            });
        }
    };
    let auth = handle.authenticate_password(target.user.clone(), target.password.clone()).await.map_err(|_| error("ssh-unreachable", json!({})))?;
    if !auth.success() {
        return Err(error("ssh-denied", json!({})));
    }
    Ok(handle)
}

fn install_command(target: &Target) -> String {
    let options = if target.with_zfs { "--machine" } else { "--machine --no-zfs" };
    let script = format!(r#"bash "$HOME/.shelly-install/scripts/install.sh" {options}"#);
    format!(
        "if [ \"$(id -u)\" -eq 0 ]; then {script} </dev/null; else command -v sudo >/dev/null || {{ echo @@no-sudo; exit 70; }}; sudo -S -p '' -v 2>/dev/null || {{ echo @@sudo-denied; exit 70; }}; sudo -n {script} </dev/null; fi"
    )
}

pub async fn install(progress: &(dyn Fn(Value) + Sync), target: Target) -> Result<Installed, ApiError> {
    begin()?;
    progress(json!({ "step": "download" }));
    let result = match crate::backend::updates::latest_core().await {
        Ok(core) => {
            progress(json!({ "line": format!("Shelly core {}", core.version) }));
            install_inner(progress, &target, &core.archive).await
        }
        Err(failure) => Err(failure)
    };
    end();
    result
}

async fn install_inner(emit: &(dyn Fn(Value) + Sync), target: &Target, core: &[u8]) -> Result<Installed, ApiError> {
    let handle = open(target).await?;
    emit(json!({ "step": "upload" }));
    let lost = |_| error("ssh-lost", json!({}));
    let uploaded = run(&handle, UPLOAD, core, |_| {}).await.map_err(lost)?;
    if uploaded.status != Some(0) {
        return Err(error("install-failed", json!({ "log": Vec::from(uploaded.lines) })));
    }
    emit(json!({ "step": "start" }));
    let mut lines = Lines::default();
    let password = format!("{}\n", target.password);
    let output = run(&handle, &install_command(target), password.as_bytes(), |line| lines.read(line, emit)).await.map_err(lost)?;
    let _ = handle.disconnect(russh::Disconnect::ByApplication, "", "en").await;
    if let Some(code) = lines.marker {
        return Err(error(code, json!({})));
    }
    match (output.status, lines.done.clone()) {
        (Some(0), Some((port, setup_key))) => Ok(Installed { address: format!("http://{}:{port}", target.host), setup_key }),
        _ => Err(lines.failed(Vec::from(output.lines)))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_hosts_people_type() {
        assert_eq!(split_host("192.168.1.20"), Some(("192.168.1.20".to_string(), 22)));
        assert_eq!(split_host("user@Server.local:2222"), Some(("server.local".to_string(), 2222)));
        assert_eq!(split_host("ssh://mini-pc/"), Some(("mini-pc".to_string(), 22)));
        assert_eq!(split_host("bad host"), None);
        assert_eq!(split_host("host:port"), None);
        assert_eq!(split_host(""), None);
    }

    #[test]
    #[ignore]
    fn installs_over_ssh_from_the_environment() {
        let host = std::env::var("SHELLY_TEST_SSH").expect("SHELLY_TEST_SSH");
        let (host, port) = split_host(&host).expect("host");
        let target = |fingerprint: Option<String>, password: &str| Target {
            host: host.clone(),
            port,
            user: std::env::var("SHELLY_TEST_USER").expect("SHELLY_TEST_USER"),
            password: password.to_string(),
            fingerprint,
            with_zfs: false
        };
        let password = std::env::var("SHELLY_TEST_PASSWORD").expect("SHELLY_TEST_PASSWORD");
        let progress = |payload: Value| println!("progress {payload}");
        tauri::async_runtime::block_on(async {
            let first = install(&progress, target(None, &password)).await.err().expect("needs confirmation");
            println!("first {} {:?}", first.code, first.details);
            let fingerprint = first.details.get("fingerprint").and_then(Value::as_str).map(str::to_string);
            let wrong = install(&progress, target(fingerprint.clone(), "wrong")).await.err().expect("wrong password");
            println!("wrong {}", wrong.code);
            let changed = install(&progress, target(Some("SHA256:other".to_string()), &password)).await.err().expect("changed");
            println!("changed {}", changed.code);
            match install(&progress, target(fingerprint, &password)).await {
                Ok(installed) => println!("installed {} {:?}", installed.address, installed.setup_key),
                Err(error) => println!("result {} {:?}", error.code, error.details)
            }
        });
    }

    #[test]
    fn cleans_colored_lines() {
        assert_eq!(strip_ansi("\u{1b}[1;31m▸\u{1b}[0m \u{1b}[1mDocker\u{1b}[0m\r"), "▸ Docker");
    }
}