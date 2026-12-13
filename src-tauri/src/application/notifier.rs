use reqwest::Method;
use serde_json::Value;
use std::sync::atomic::{AtomicU64, Ordering};
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_notification::NotificationExt;

use crate::application::locale::Language;
use crate::application::session::AppState;
use crate::application::ui::island;
use crate::backend::api;

const MAIN_WINDOW: &str = "main";
const SHOWN_ONE_BY_ONE: usize = 3;
const TITLE_LIMIT: usize = 100;
const TEXT_LIMIT: usize = 300;
const NOTICE_EVENT: &str = "island:notice";

#[derive(Default)]
pub struct Notifier {
    last_seen: AtomicU64
}

struct Item {
    id: u64,
    kind: String,
    is_alert: bool,
    title: String,
    text: String
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Notice {
    kind: String,
    is_alert: bool,
    title: String,
    text: String
}

fn is_enabled(app: &AppHandle) -> bool {
    let state = app.state::<AppState>();
    let settings = state.settings.lock().map(|settings| settings.device_notifications).unwrap_or(None);
    settings.unwrap_or(true)
}

fn language(app: &AppHandle) -> Language {
    let state = app.state::<AppState>();
    let stored = state.settings.lock().ok().and_then(|settings| settings.language.clone());
    Language::stored(stored.as_deref())
}

fn is_looking(app: &AppHandle) -> bool {
    app.get_webview_window(MAIN_WINDOW)
        .map(|window| window.is_visible().unwrap_or(false) && !window.is_minimized().unwrap_or(false) && window.is_focused().unwrap_or(false))
        .unwrap_or(false)
}

fn shorten(text: &str, limit: usize) -> String {
    if text.chars().count() <= limit {
        return text.to_string();
    }
    let mut kept: String = text.chars().take(limit - 1).collect();
    kept.push('…');
    kept
}

fn unread(list: &Value, language: Language) -> Vec<Item> {
    let pick = |value: &Value| value.get(language.code()).or_else(|| value.get("en")).and_then(Value::as_str).unwrap_or_default().to_string();
    list.as_array()
        .map(|items| {
            items
                .iter()
                .filter(|item| !item.get("isRead").and_then(Value::as_bool).unwrap_or(true))
                .filter_map(|item| {
                    let id = item.get("id").and_then(Value::as_str)?.parse::<u64>().ok()?;
                    let kind = item.get("kind").and_then(Value::as_str).unwrap_or("project").to_string();
                    let is_alert = item.get("journalId").map(|value| !value.is_null()).unwrap_or(false);
                    Some(Item { id, kind, is_alert, title: pick(item.get("title")?), text: pick(item.get("text")?) })
                })
                .collect()
        })
        .unwrap_or_default()
}

fn newest(list: &Value) -> u64 {
    list.as_array()
        .map(|items| items.iter().filter_map(|item| item.get("id").and_then(Value::as_str)?.parse::<u64>().ok()).max().unwrap_or(0))
        .unwrap_or(0)
}

fn show(app: &AppHandle, title: &str, text: &str) {
    let _ = app.notification().builder().title(shorten(title, TITLE_LIMIT)).body(shorten(text, TEXT_LIMIT)).show();
}

pub fn remember_current(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Ok(list) = api::authed(&app, Method::GET, "/notifications", None).await {
            app.state::<Notifier>().last_seen.fetch_max(newest(&list), Ordering::Relaxed);
        }
    });
}

pub fn on_updated(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let Ok(list) = api::authed(&app, Method::GET, "/notifications", None).await else {
            return;
        };
        let notifier = app.state::<Notifier>();
        let previous = notifier.last_seen.fetch_max(newest(&list), Ordering::Relaxed);
        if previous == 0 || !is_enabled(&app) || is_looking(&app) {
            return;
        }
        let language = language(&app);
        let mut fresh: Vec<Item> = unread(&list, language).into_iter().filter(|item| item.id > previous).collect();
        fresh.sort_by_key(|item| item.id);
        if island::state(&app).is_enabled {
            let notices: Vec<Notice> = fresh.into_iter().map(|item| Notice { kind: item.kind, is_alert: item.is_alert, title: shorten(&item.title, TITLE_LIMIT), text: shorten(&item.text, TEXT_LIMIT) }).collect();
            let _ = app.emit(NOTICE_EVENT, notices);
            return;
        }
        if fresh.len() > SHOWN_ONE_BY_ONE {
            let text = match language {
                Language::Russian => format!("Новых уведомлений: {}", fresh.len()),
                Language::English => format!("{} new notifications", fresh.len())
            };
            show(&app, "Shelly", &text);
            return;
        }
        for item in fresh {
            show(&app, &item.title, &item.text);
        }
    });
}