use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

use crate::application::session::AppState;
use crate::application::settings;

#[cfg(windows)]
mod apps;
#[cfg(windows)]
pub mod dock;
mod platform;
#[cfg(windows)]
pub mod popup;
#[cfg(windows)]
mod shell;

pub use platform::Platform;

pub const WINDOW_PREFIX: &str = "taskbar-";
pub const DOCK_WINDOW: &str = "taskbar-dock";
pub const CHANGED_EVENT: &str = "taskbar:changed";

#[cfg(windows)]
const GUARD_ARG: &str = "--taskbar-guard";

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Thumb {
    pub window_id: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TaskbarState {
    pub platform: Platform,
    pub is_supported: bool,
    pub is_enabled: bool
}

pub fn is_enabled(app: &AppHandle) -> bool {
    let state = app.state::<AppState>();
    let enabled = state.settings.lock().map(|settings| settings.taskbar).unwrap_or(None);
    is_supported() && enabled == Some(true)
}

pub fn is_supported() -> bool {
    Platform::current().is_ready()
}

pub fn state(app: &AppHandle) -> TaskbarState {
    TaskbarState { platform: Platform::current(), is_supported: is_supported(), is_enabled: is_enabled(app) }
}

fn save(app: &AppHandle, is_enabled: bool) -> Result<(), String> {
    let state = app.state::<AppState>();
    let mut settings = state.settings.lock().map_err(|_| "storage".to_string())?;
    settings.taskbar = Some(is_enabled);
    settings::save(&state.data_dir, &settings)
}

pub fn set(app: &AppHandle, is_enabled: bool) -> Result<TaskbarState, String> {
    if !is_supported() {
        return Err("unsupported".to_string());
    }
    save(app, is_enabled)?;
    if is_enabled {
        start(app)?;
    } else {
        stop(app);
    }
    crate::application::autostart::follow_taskbar(app);
    let current = state(app);
    let _ = app.emit(CHANGED_EVENT, current);
    Ok(current)
}

pub fn setup(app: &AppHandle) {
    #[cfg(windows)]
    {
        let marker = windows_impl::marker(app);
        shell::restore_from_marker(&marker);
    }
    if is_enabled(app) {
        let _ = start(app);
    }
}

pub fn shutdown(app: &AppHandle) {
    stop(app);
}

#[cfg(windows)]
pub fn run_guard_if_requested() -> bool {
    let args: Vec<String> = std::env::args().collect();
    if args.get(1).map(String::as_str) != Some(GUARD_ARG) {
        return false;
    }
    let (Some(pid), Some(marker)) = (args.get(2).and_then(|pid| pid.parse::<u32>().ok()), args.get(3)) else {
        return true;
    };
    shell::wait_for_process(pid);
    shell::restore_from_marker(std::path::Path::new(marker));
    true
}

#[cfg(not(windows))]
pub fn run_guard_if_requested() -> bool {
    false
}

#[cfg(windows)]
fn start(app: &AppHandle) -> Result<(), String> {
    windows_impl::start(app)
}

#[cfg(not(windows))]
fn start(_app: &AppHandle) -> Result<(), String> {
    Err("unsupported".to_string())
}

#[cfg(windows)]
fn stop(app: &AppHandle) {
    windows_impl::stop(app);
}

#[cfg(not(windows))]
fn stop(_app: &AppHandle) {}

#[cfg(windows)]
mod windows_impl {
    use std::os::windows::process::CommandExt;
    use std::path::PathBuf;
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::{Arc, Mutex};
    use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

    use super::{dock, popup, shell, DOCK_WINDOW, GUARD_ARG};
    use crate::application::session::AppState;

    const MARKER_FILE: &str = "taskbar-hidden.json";
    const DOCK_HEIGHT: f64 = 84.0;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;

    struct Running {
        previous: u32,
        dock: isize,
        hotkey_thread: u32,
        keeper: Arc<AtomicBool>,
        watcher: Arc<AtomicBool>
    }

    static RUNNING: Mutex<Option<Running>> = Mutex::new(None);
    static IS_GUARDED: AtomicBool = AtomicBool::new(false);

    pub fn marker(app: &AppHandle) -> PathBuf {
        app.state::<AppState>().data_dir.join(MARKER_FILE)
    }

    fn spawn_guard(marker: &PathBuf) {
        if IS_GUARDED.swap(true, Ordering::SeqCst) {
            return;
        }
        let Ok(exe) = std::env::current_exe() else {
            IS_GUARDED.store(false, Ordering::SeqCst);
            return;
        };
        let spawned = std::process::Command::new(exe)
            .arg(GUARD_ARG)
            .arg(std::process::id().to_string())
            .arg(marker)
            .creation_flags(CREATE_NO_WINDOW)
            .spawn();
        if spawned.is_err() {
            IS_GUARDED.store(false, Ordering::SeqCst);
        }
    }

    fn open_dock(app: &AppHandle) -> Result<isize, String> {
        if let Some(window) = app.get_webview_window(DOCK_WINDOW) {
            let _ = window.destroy();
        }
        let window = WebviewWindowBuilder::new(app, DOCK_WINDOW, WebviewUrl::App("taskbar/dock".into()))
            .title("Shelly")
            .decorations(false)
            .transparent(true)
            .shadow(false)
            .resizable(false)
            .skip_taskbar(true)
            .always_on_top(true)
            .focused(false)
            .visible(false)
            .build()
            .map_err(|error| error.to_string())?;
        let monitor = window.primary_monitor().ok().flatten().ok_or_else(|| "monitor".to_string())?;
        let position = monitor.position();
        let size = monitor.size();
        let height = (DOCK_HEIGHT * monitor.scale_factor()).round() as i32;
        let raw = window.hwnd().map_err(|error| error.to_string())?.0 as isize;
        super::apps::ignore(raw);
        shell::register_dock(raw, shell::dock_rect(position.x, position.y, size.width as i32, size.height as i32, height));
        Ok(raw)
    }

    pub fn start(app: &AppHandle) -> Result<(), String> {
        let mut running = RUNNING.lock().map_err(|_| "state".to_string())?;
        if running.is_some() {
            return Ok(());
        }
        let marker = marker(app);
        let previous = shell::hide_windows_taskbar(&marker)?;
        spawn_guard(&marker);
        let keeper = shell::keep_hidden();
        let dock = match open_dock(app) {
            Ok(dock) => dock,
            Err(error) => {
                keeper.store(false, Ordering::Relaxed);
                shell::restore_windows_taskbar(previous, &marker);
                return Err(error);
            }
        };
        let handle = app.clone();
        let hotkey_thread = shell::listen_restore_hotkey(move || {
            let app = handle.clone();
            let _ = handle.run_on_main_thread(move || {
                let _ = super::set(&app, false);
            });
        });
        let _ = popup::create(app);
        let watcher = dock::watch(app);
        *running = Some(Running { previous, dock, hotkey_thread, keeper, watcher });
        Ok(())
    }

    pub fn stop(app: &AppHandle) {
        let Some(running) = RUNNING.lock().ok().and_then(|mut running| running.take()) else { return };
        running.keeper.store(false, Ordering::Relaxed);
        running.watcher.store(false, Ordering::Relaxed);
        shell::stop_listening(running.hotkey_thread);
        popup::close(app);
        if let Some(window) = app.get_webview_window(popup::POPUP_WINDOW) {
            let _ = window.destroy();
        }
        shell::unregister_dock(running.dock);
        if let Some(window) = app.get_webview_window(DOCK_WINDOW) {
            let _ = window.destroy();
        }
        shell::restore_windows_taskbar(running.previous, &marker(app));
    }
}