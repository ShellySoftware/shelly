use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

use tauri::{AppHandle, Emitter, Manager};

use super::apps::{self, OpenWindow};
pub use super::apps::DockApp;
use crate::application::session::AppState;
use crate::application::settings;
use crate::application::ui::tray;

pub const APPS_EVENT: &str = "taskbar:apps";
const WATCH_EVERY: Duration = Duration::from_millis(400);

#[derive(Default)]
struct Cache {
    order: Vec<String>,
    names: HashMap<String, (String, Option<String>)>,
    last: Vec<DockApp>
}

static CACHE: Mutex<Option<Cache>> = Mutex::new(None);

fn pinned(app: &AppHandle) -> Vec<String> {
    app.state::<AppState>().settings.lock().map(|settings| settings.taskbar_pinned.clone()).unwrap_or_default()
}

fn save_pinned(app: &AppHandle, change: impl FnOnce(&mut Vec<String>)) {
    let state = app.state::<AppState>();
    let Ok(mut settings) = state.settings.lock() else { return };
    change(&mut settings.taskbar_pinned);
    let _ = settings::save(&state.data_dir, &settings);
}

fn compute(app: &AppHandle, windows: &[OpenWindow]) -> Vec<DockApp> {
    let pinned = pinned(app);
    let Ok(mut cache) = CACHE.lock() else { return Vec::new() };
    let cache = cache.get_or_insert_with(Cache::default);
    apps::build(windows, &pinned, &mut cache.order, &mut cache.names)
}

pub fn snapshot(app: &AppHandle) -> Vec<DockApp> {
    compute(app, &apps::open_windows())
}

fn refresh(app: &AppHandle) {
    let current = snapshot(app);
    let Ok(mut cache) = CACHE.lock() else { return };
    let cache = cache.get_or_insert_with(Cache::default);
    if cache.last != current {
        cache.last = current.clone();
        let _ = app.emit(APPS_EVENT, current);
    }
}

pub fn watch(app: &AppHandle) -> Arc<AtomicBool> {
    let is_active = Arc::new(AtomicBool::new(true));
    let flag = is_active.clone();
    let app = app.clone();
    thread::spawn(move || {
        while flag.load(Ordering::Relaxed) {
            refresh(&app);
            thread::sleep(WATCH_EVERY);
        }
    });
    is_active
}

fn windows_of(id: &str) -> Vec<OpenWindow> {
    apps::open_windows().into_iter().filter(|window| apps::app_id(&window.path) == id).collect()
}

fn path_of(app: &AppHandle, id: &str) -> Option<String> {
    pinned(app).into_iter().find(|path| apps::app_id(path) == id).or_else(|| windows_of(id).into_iter().next().map(|window| window.path))
}

pub fn activate(app: &AppHandle, id: &str) -> bool {
    let windows = windows_of(id);
    let is_done = if windows.is_empty() { path_of(app, id).is_some_and(|path| apps::launch(&path)) } else { apps::activate(&windows) };
    refresh(app);
    is_done
}

pub fn launch(app: &AppHandle, id: &str) -> bool {
    path_of(app, id).is_some_and(|path| apps::launch(&path))
}

fn set_pinned(app: &AppHandle, id: &str, is_pinned: bool) {
    let Some(path) = path_of(app, id) else { return };
    save_pinned(app, |list| {
        list.retain(|item| apps::app_id(item) != id);
        if is_pinned {
            list.push(path);
        }
    });
    refresh(app);
}

pub fn app_action(app: &AppHandle, id: &str, action: &str) -> bool {
    match action {
        "new" => launch(app, id),
        "pin" => {
            set_pinned(app, id, true);
            true
        }
        "unpin" => {
            set_pinned(app, id, false);
            true
        }
        "close" => {
            apps::close(&windows_of(id));
            true
        }
        _ => false
    }
}

pub fn window_action(app: &AppHandle, window_id: &str, action: &str) -> bool {
    let Ok(raw) = window_id.parse::<isize>() else { return false };
    let Some(window) = apps::open_windows().into_iter().find(|window| window.hwnd == raw) else { return false };
    match action {
        "activate" => apps::focus(&window),
        "close" => apps::close(std::slice::from_ref(&window)),
        _ => return false
    }
    refresh(app);
    true
}

pub fn shelly_action(app: &AppHandle, action: &str) -> bool {
    match action {
        "open" => tray::show_main_window(app),
        "restore" => {
            let _ = super::set(app, false);
        }
        _ => return false
    }
    true
}