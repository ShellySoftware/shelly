use futures_util::future::join_all;
use mdns_sd::{ServiceDaemon, ServiceEvent};
use reqwest::Method;
use serde::Serialize;
use serde_json::Value;
use std::collections::HashMap;
use std::net::Ipv4Addr;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

use crate::application::session::{self, AppState};
use crate::application::settings;
use crate::backend::api;

const SERVICE: &str = "_shelly._tcp.local.";
const FIND_WAIT: Duration = Duration::from_millis(2500);
const PROBE_TIMEOUT: Duration = Duration::from_secs(3);
const ADDRESS_LIMIT: usize = 8;

static IS_LOCATING: AtomicBool = AtomicBool::new(false);

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct FoundServer {
    pub id: String,
    pub name: String,
    pub address: String,
    pub version: Option<String>
}

pub fn is_id(value: &str) -> bool {
    value.len() == 32 && value.chars().all(|char| char.is_ascii_digit() || ('a'..='f').contains(&char))
}

fn rank(ip: &Ipv4Addr) -> u8 {
    let [first, second, ..] = ip.octets();
    match (first, second) {
        (192, 168) => 0,
        (10, _) => 1,
        (172, 16..=31) => 2,
        (100, 64..=127) => 4,
        (169, 254) => 5,
        _ => 3
    }
}

fn browse_blocking(wait: Duration) -> Vec<FoundServer> {
    let Ok(daemon) = ServiceDaemon::new() else {
        return Vec::new();
    };
    let mut found: HashMap<String, (u8, FoundServer)> = HashMap::new();
    if let Ok(receiver) = daemon.browse(SERVICE) {
        let deadline = Instant::now() + wait;
        while let Ok(event) = receiver.recv_deadline(deadline) {
            let ServiceEvent::ServiceResolved(service) = event else { continue };
            let Some(id) = service.get_property_val_str("id").filter(|id| is_id(id)).map(str::to_string) else { continue };
            let Some(ip) = service.get_addresses_v4().into_iter().filter(|ip| !ip.is_loopback()).min_by_key(rank) else { continue };
            let score = rank(&ip);
            if found.get(&id).is_some_and(|(best, _)| *best <= score) {
                continue;
            }
            let name = service.get_property_val_str("name").map(str::trim).filter(|name| !name.is_empty()).unwrap_or("Shelly").chars().take(64).collect();
            let version = service.get_property_val_str("version").map(|version| version.chars().take(32).collect());
            let address = format!("http://{ip}:{}", service.get_port());
            found.insert(id.clone(), (score, FoundServer { id, name, address, version }));
        }
    }
    let _ = daemon.shutdown();
    let mut servers: Vec<FoundServer> = found.into_values().map(|(_, server)| server).collect();
    servers.sort_by(|left, right| left.name.cmp(&right.name).then_with(|| left.address.cmp(&right.address)));
    servers
}

pub async fn browse() -> Vec<FoundServer> {
    tauri::async_runtime::spawn_blocking(|| browse_blocking(FIND_WAIT)).await.unwrap_or_default()
}

pub async fn identify(origin: &str) -> Option<String> {
    let response = api::client().get(format!("{origin}/api/health")).timeout(PROBE_TIMEOUT).send().await.ok()?;
    let value = response.json::<Value>().await.ok()?;
    value.get("id").and_then(Value::as_str).filter(|id| is_id(id)).map(str::to_string)
}

fn switch(app: &AppHandle, origin: &str) -> bool {
    let state = app.state::<AppState>();
    let Ok(mut settings) = state.settings.lock() else {
        return false;
    };
    let Some(current) = settings.current_mut() else {
        return false;
    };
    current.origin = origin.to_string();
    if settings::save(&state.data_dir, &settings).is_err() {
        return false;
    }
    drop(settings);
    session::start_realtime(app);
    crate::commands::server::notify(app);
    true
}

pub async fn locate(app: &AppHandle) -> Option<String> {
    if IS_LOCATING.swap(true, Ordering::SeqCst) {
        return None;
    }
    let result = find_again(app).await;
    IS_LOCATING.store(false, Ordering::SeqCst);
    result
}

async fn find_again(app: &AppHandle) -> Option<String> {
    let state = app.state::<AppState>();
    let (current, id, addresses) = {
        let settings = state.settings.lock().ok()?;
        let current = settings.current()?;
        (Some(current.origin.clone()), current.id.clone()?, current.addresses.clone())
    };
    let known: Vec<String> = addresses.into_iter().filter(|address| Some(address) != current.as_ref()).collect();
    let probes = join_all(known.iter().map(|address| async move { (address.clone(), identify(address).await) }));
    let (found, probed) = tokio::join!(browse(), probes);
    for server in found.into_iter().filter(|server| server.id == id && Some(&server.address) != current.as_ref()) {
        if identify(&server.address).await.as_deref() == Some(id.as_str()) && switch(app, &server.address) {
            return Some(server.address);
        }
    }
    let (address, _) = probed.into_iter().find(|(_, found)| found.as_deref() == Some(id.as_str()))?;
    switch(app, &address).then_some(address)
}

pub fn remember(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let Some(key) = app.state::<AppState>().current_key() else {
            return;
        };
        let Ok(access) = api::authed(&app, Method::GET, "/access", None).await else {
            return;
        };
        let Some(id) = access.get("id").and_then(Value::as_str).filter(|id| is_id(id)).map(str::to_string) else {
            return;
        };
        let addresses: Vec<String> = access.get("addresses").and_then(Value::as_array).into_iter().flatten()
            .filter_map(|item| item.get("address").and_then(Value::as_str))
            .filter(|address| address.starts_with("http://") || address.starts_with("https://"))
            .filter(|address| address.len() <= 253)
            .take(ADDRESS_LIMIT)
            .map(str::to_string)
            .collect();
        let name = access.get("name").and_then(Value::as_str).map(str::trim).filter(|name| !name.is_empty()).map(|name| name.chars().take(64).collect::<String>());
        let state = app.state::<AppState>();
        let Ok(mut settings) = state.settings.lock() else {
            return;
        };
        let Some(saved) = settings.find_mut(&key) else {
            return;
        };
        if saved.id.as_ref().is_some_and(|known| known != &id) {
            return;
        }
        let changed = saved.id.as_deref() != Some(id.as_str()) || saved.addresses != addresses || (name.is_some() && saved.name != name);
        if !changed {
            return;
        }
        saved.id = Some(id.clone());
        saved.addresses = addresses;
        if name.is_some() {
            saved.name = name;
        }
        let duplicates: Vec<String> = settings.servers.iter().filter(|other| other.key != key && other.id.as_deref() == Some(id.as_str())).map(|other| other.key.clone()).collect();
        settings.servers.retain(|other| !duplicates.contains(&other.key));
        let _ = settings::save(&state.data_dir, &settings);
        drop(settings);
        for duplicate in duplicates {
            session::forget_token_of(&app, &duplicate);
        }
        crate::commands::server::notify(&app);
    });
}