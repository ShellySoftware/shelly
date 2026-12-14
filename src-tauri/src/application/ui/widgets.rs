use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use tauri::utils::config::WindowEffectsConfig;
use tauri::window::{Effect, EffectState};
use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};

use crate::application::session::AppState;
use crate::application::settings;

pub const WINDOW_PREFIX: &str = "widget-";
const CHANGED_EVENT: &str = "widgets:changed";
const SAVE_DELAY: Duration = Duration::from_millis(600);
const PLACED_LIMIT: usize = 40;
const SIDE_MIN: f64 = 80.0;
const SIDE_MAX: f64 = 1600.0;
const SETTLE: Duration = Duration::from_millis(450);
const HOVER_TICK: Duration = Duration::from_millis(90);
const HOVER_EVENT: &str = "widget:hover";
const GLASS_RADIUS: f64 = 14.0;
#[cfg(windows)]
const WINDOWS_CORNER: f64 = 8.0;

static IS_SAVE_PENDING: AtomicBool = AtomicBool::new(false);
static MOVING: Mutex<Option<HashMap<String, Instant>>> = Mutex::new(None);
static IS_WATCHING_HOVER: AtomicBool = AtomicBool::new(false);

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq)]
pub struct WidgetSize {
    pub width: f64,
    pub height: f64
}

#[derive(Serialize, Deserialize, Clone, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PlacedWidget {
    pub key: String,
    pub project: String,
    pub widget: String,
    pub page: String,
    pub size: WidgetSize,
    pub min: WidgetSize,
    pub max: WidgetSize,
    pub is_resizable: bool,
    #[serde(default)]
    pub is_on_top: bool,
    #[serde(default)]
    pub position: Option<(i32, i32)>
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewWidget {
    pub project: String,
    pub widget: String,
    pub page: String,
    pub size: WidgetSize,
    pub min: WidgetSize,
    pub max: WidgetSize,
    pub is_resizable: bool
}

fn label_of(key: &str) -> String {
    format!("{WINDOW_PREFIX}{key}")
}

fn clamp(size: WidgetSize) -> WidgetSize {
    WidgetSize { width: size.width.clamp(SIDE_MIN, SIDE_MAX), height: size.height.clamp(SIDE_MIN, SIDE_MAX) }
}

fn is_page(page: &str) -> bool {
    page.len() <= 200
        && page.ends_with(".html")
        && page.split('/').all(|part| !part.is_empty() && part != "." && part != ".." && part.chars().all(|char| char.is_ascii_alphanumeric() || "-_.".contains(char)))
}

fn is_widget_id(id: &str) -> bool {
    (1..=32).contains(&id.len()) && id.as_bytes()[0].is_ascii_lowercase() && id.bytes().all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-')
}

pub fn list(app: &AppHandle) -> Vec<PlacedWidget> {
    let state = app.state::<AppState>();
    state.settings.lock().map(|settings| settings.widgets.clone()).unwrap_or_default()
}

pub fn get(app: &AppHandle, key: &str) -> Option<PlacedWidget> {
    list(app).into_iter().find(|placed| placed.key == key)
}

fn update(app: &AppHandle, change: impl FnOnce(&mut Vec<PlacedWidget>)) -> Result<(), String> {
    let state = app.state::<AppState>();
    let mut stored = state.settings.lock().map_err(|_| "storage".to_string())?;
    change(&mut stored.widgets);
    settings::save(&state.data_dir, &stored)
}

fn save_later(app: &AppHandle) {
    if IS_SAVE_PENDING.swap(true, Ordering::SeqCst) {
        return;
    }
    let app = app.clone();
    thread::spawn(move || {
        thread::sleep(SAVE_DELAY);
        IS_SAVE_PENDING.store(false, Ordering::SeqCst);
        let _ = update(&app, |_| ());
    });
}

fn remember(app: &AppHandle, key: &str, change: impl FnOnce(&mut PlacedWidget)) {
    let state = app.state::<AppState>();
    let Ok(mut stored) = state.settings.lock() else { return };
    if let Some(placed) = stored.widgets.iter_mut().find(|placed| placed.key == key) {
        change(placed);
    }
    drop(stored);
    save_later(app);
}

fn is_on_top(app: &AppHandle, key: &str) -> bool {
    get(app, key).map(|placed| placed.is_on_top).unwrap_or(true)
}

fn lift_while_moving(app: &AppHandle, window: &WebviewWindow, key: &str) {
    if is_on_top(app, key) {
        return;
    }
    let Ok(mut moving) = MOVING.lock() else { return };
    let started = moving.get_or_insert_with(HashMap::new).insert(key.to_string(), Instant::now()).is_none();
    drop(moving);
    if !started {
        return;
    }
    let _ = window.set_always_on_bottom(false);
    let app = app.clone();
    let window = window.clone();
    let key = key.to_string();
    thread::spawn(move || loop {
        thread::sleep(SETTLE / 3);
        let Ok(mut moving) = MOVING.lock() else { return };
        let Some(map) = moving.as_mut() else { return };
        let is_settled = map.get(&key).map(|last| last.elapsed() >= SETTLE).unwrap_or(true);
        if !is_settled {
            continue;
        }
        map.remove(&key);
        drop(moving);
        if !is_on_top(&app, &key) {
            let _ = window.set_always_on_bottom(true);
        }
        return;
    });
}

fn is_on_screen(window: &WebviewWindow, position: (i32, i32)) -> bool {
    window.available_monitors().unwrap_or_default().iter().any(|monitor| {
        let origin = monitor.position();
        let size = monitor.size();
        position.0 >= origin.x && position.1 >= origin.y && position.0 < origin.x + size.width as i32 - 40 && position.1 < origin.y + size.height as i32 - 40
    })
}

fn place(window: &WebviewWindow, placed: &PlacedWidget) {
    if let Some(position) = placed.position.filter(|position| is_on_screen(window, *position)) {
        let _ = window.set_position(PhysicalPosition::new(position.0, position.1));
        return;
    }
    let Ok(Some(monitor)) = window.primary_monitor() else { return };
    let scale = monitor.scale_factor();
    let left = monitor.position().x as f64 + (monitor.size().width as f64 - placed.size.width * scale) / 2.0;
    let top = monitor.position().y as f64 + (monitor.size().height as f64 - placed.size.height * scale) / 2.0;
    let _ = window.set_position(PhysicalPosition::new(left.round() as i32, top.round() as i32));
}

fn open_window(app: &AppHandle, placed: &PlacedWidget) {
    let label = label_of(&placed.key);
    if app.get_webview_window(&label).is_some() {
        return;
    }
    let min = clamp(placed.min);
    let max = clamp(placed.max);
    let size = WidgetSize { width: placed.size.width.clamp(min.width, max.width), height: placed.size.height.clamp(min.height, max.height) };
    let built = WebviewWindowBuilder::new(app, &label, WebviewUrl::App(format!("widget?key={}", placed.key).into()))
        .title("Shelly")
        .inner_size(size.width, size.height)
        .min_inner_size(min.width, min.height)
        .max_inner_size(max.width, max.height)
        .resizable(placed.is_resizable)
        .maximizable(false)
        .minimizable(false)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .skip_taskbar(true)
        .always_on_top(placed.is_on_top)
        .always_on_bottom(!placed.is_on_top)
        .focused(false)
        .visible(false)
        .build();
    let Ok(window) = built else { return };
    place(&window, placed);
    let key = placed.key.clone();
    let handle = app.clone();
    let watched = window.clone();
    window.on_window_event(move |event| match event {
        WindowEvent::Moved(position) => {
            lift_while_moving(&handle, &watched, &key);
            remember(&handle, &key, |placed| placed.position = Some((position.x, position.y)));
        }
        WindowEvent::Resized(_) if watched.is_maximized().unwrap_or(false) => {
            let _ = watched.unmaximize();
        }
        WindowEvent::Resized(size) => {
            let scale = watched.scale_factor().unwrap_or(1.0);
            let logical: LogicalSize<f64> = size.to_logical(scale);
            if logical.width > 0.0 && logical.height > 0.0 {
                remember(&handle, &key, |placed| placed.size = WidgetSize { width: logical.width.round(), height: logical.height.round() });
            }
        }
        _ => {}
    });
}

fn is_cursor_over(app: &AppHandle, window: &WebviewWindow) -> bool {
    let (Ok(cursor), Ok(origin), Ok(size)) = (app.cursor_position(), window.outer_position(), window.outer_size()) else { return false };
    cursor.x >= origin.x as f64 && cursor.y >= origin.y as f64 && cursor.x < (origin.x + size.width as i32) as f64 && cursor.y < (origin.y + size.height as i32) as f64
}

fn watch_hover(app: &AppHandle) {
    if IS_WATCHING_HOVER.swap(true, Ordering::SeqCst) {
        return;
    }
    let app = app.clone();
    thread::spawn(move || {
        let mut hovered: HashMap<String, bool> = HashMap::new();
        loop {
            thread::sleep(HOVER_TICK);
            let windows: Vec<WebviewWindow> = app.webview_windows().into_values().filter(|window| window.label().starts_with(WINDOW_PREFIX)).collect();
            hovered.retain(|label, _| windows.iter().any(|window| window.label() == label));
            for window in windows {
                let is_over = window.is_visible().unwrap_or(false) && is_cursor_over(&app, &window);
                if hovered.get(window.label()) != Some(&is_over) {
                    hovered.insert(window.label().to_string(), is_over);
                    let _ = window.emit_to(window.label(), HOVER_EVENT, is_over);
                }
            }
        }
    });
}

pub fn painted(app: &AppHandle, key: &str) {
    let Some(window) = app.get_webview_window(&label_of(key)) else { return };
    if !window.is_visible().unwrap_or(true) {
        let _ = window.show();
    }
}

pub fn setup(app: &AppHandle) {
    for placed in list(app) {
        open_window(app, &placed);
    }
    watch_hover(app);
}

pub fn add(app: &AppHandle, new: NewWidget) -> Result<PlacedWidget, String> {
    if !crate::backend::pages::is_project_id(&new.project) || !is_widget_id(&new.widget) || !is_page(&new.page) {
        return Err("invalid-input".to_string());
    }
    if let Some(placed) = list(app).into_iter().find(|placed| placed.project == new.project && placed.widget == new.widget) {
        open_window(app, &placed);
        return Ok(placed);
    }
    if list(app).len() >= PLACED_LIMIT {
        return Err("limit".to_string());
    }
    let mut bytes = [0u8; 8];
    getrandom::fill(&mut bytes).map_err(|_| "unknown".to_string())?;
    let key = bytes.iter().map(|byte| format!("{byte:02x}")).collect::<String>();
    let min = clamp(new.min);
    let max = clamp(new.max);
    let placed = PlacedWidget {
        key,
        project: new.project,
        widget: new.widget,
        page: new.page,
        size: WidgetSize { width: new.size.width.clamp(min.width, max.width), height: new.size.height.clamp(min.height, max.height) },
        min,
        max,
        is_resizable: new.is_resizable,
        is_on_top: false,
        position: None
    };
    let stored = placed.clone();
    update(app, |widgets| widgets.push(stored))?;
    open_window(app, &placed);
    let _ = app.emit(CHANGED_EVENT, list(app));
    Ok(placed)
}

pub fn remove(app: &AppHandle, key: &str) -> Result<(), String> {
    update(app, |widgets| widgets.retain(|placed| placed.key != key))?;
    if let Some(window) = app.get_webview_window(&label_of(key)) {
        let _ = window.destroy();
    }
    let _ = app.emit(CHANGED_EVENT, list(app));
    Ok(())
}

pub fn reload(app: &AppHandle, project: &str, fresh: Vec<NewWidget>, only: Option<&str>) -> Result<(), String> {
    update(app, |widgets| {
        for placed in widgets.iter_mut().filter(|placed| placed.project == project) {
            let Some(new) = fresh.iter().find(|new| new.project == project && new.widget == placed.widget && is_page(&new.page)) else { continue };
            placed.page = new.page.clone();
            placed.min = clamp(new.min);
            placed.max = clamp(new.max);
            placed.is_resizable = new.is_resizable;
            placed.size = WidgetSize { width: placed.size.width.clamp(placed.min.width, placed.max.width), height: placed.size.height.clamp(placed.min.height, placed.max.height) };
        }
    })?;
    for placed in list(app).into_iter().filter(|placed| placed.project == project && only.is_none_or(|key| key == placed.key)) {
        let Some(window) = app.get_webview_window(&label_of(&placed.key)) else { continue };
        let _ = window.set_resizable(placed.is_resizable);
        let _ = window.set_min_size(Some(LogicalSize::new(placed.min.width, placed.min.height)));
        let _ = window.set_max_size(Some(LogicalSize::new(placed.max.width, placed.max.height)));
        let _ = window.set_size(LogicalSize::new(placed.size.width, placed.size.height));
        let _ = window.reload();
    }
    let _ = app.emit(CHANGED_EVENT, list(app));
    Ok(())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Glass {
    pub is_blurred: bool,
    pub radius: f64
}

#[cfg(windows)]
fn round_corners(window: &WebviewWindow) {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::Graphics::Dwm::{DwmSetWindowAttribute, DWMWA_WINDOW_CORNER_PREFERENCE, DWMWCP_ROUND, DWM_WINDOW_CORNER_PREFERENCE};
    let Ok(handle) = window.hwnd() else { return };
    let preference = DWMWCP_ROUND;
    unsafe {
        let _ = DwmSetWindowAttribute(HWND(handle.0), DWMWA_WINDOW_CORNER_PREFERENCE, &preference as *const DWM_WINDOW_CORNER_PREFERENCE as *const _, std::mem::size_of::<DWM_WINDOW_CORNER_PREFERENCE>() as u32);
    }
}

fn glass_effects() -> Option<WindowEffectsConfig> {
    let effect = if cfg!(windows) {
        Effect::Blur
    } else if cfg!(target_os = "macos") {
        Effect::Popover
    } else {
        return None;
    };
    Some(WindowEffectsConfig { effects: vec![effect], state: Some(EffectState::Active), radius: Some(GLASS_RADIUS), color: None, interactive: false })
}

pub fn set_glass(app: &AppHandle, key: &str, is_on: bool) -> Glass {
    let Some(window) = app.get_webview_window(&label_of(key)) else { return Glass { is_blurred: false, radius: GLASS_RADIUS } };
    let effects = if is_on { glass_effects() } else { None };
    let is_blurred = effects.is_some() && window.set_effects(effects).is_ok();
    if !is_on {
        let _ = window.set_effects(None);
    }
    #[cfg(windows)]
    if is_blurred {
        round_corners(&window);
        return Glass { is_blurred, radius: WINDOWS_CORNER };
    }
    Glass { is_blurred, radius: GLASS_RADIUS }
}

pub fn set_on_top(app: &AppHandle, key: &str, is_on_top: bool) -> Result<(), String> {
    update(app, |widgets| {
        if let Some(placed) = widgets.iter_mut().find(|placed| placed.key == key) {
            placed.is_on_top = is_on_top;
        }
    })?;
    if let Some(window) = app.get_webview_window(&label_of(key)) {
        let _ = window.set_always_on_bottom(!is_on_top);
        let _ = window.set_always_on_top(is_on_top);
    }
    let _ = app.emit(CHANGED_EVENT, list(app));
    Ok(())
}