use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;
use std::thread;
use std::time::Duration;

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindowBuilder};
use windows::Win32::Foundation::{POINT, RECT};
use windows::Win32::Graphics::Dwm::{
    DwmQueryThumbnailSourceSize, DwmRegisterThumbnail, DwmUnregisterThumbnail, DwmUpdateThumbnailProperties, DWM_THUMBNAIL_PROPERTIES, DWM_TNP_OPACITY, DWM_TNP_RECTDESTINATION,
    DWM_TNP_SOURCECLIENTAREAONLY, DWM_TNP_VISIBLE
};
use windows::Win32::UI::WindowsAndMessaging::{GetCursorPos, GetWindowLongPtrW, SetWindowLongPtrW, SetWindowPos, ShowWindow, SW_HIDE, GWL_EXSTYLE, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE, SWP_SHOWWINDOW, WS_EX_APPWINDOW, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW};

use super::apps;
use super::dock::{self, DockApp};
use super::{Thumb, DOCK_WINDOW};

pub const POPUP_WINDOW: &str = "taskbar-popup";
const CONTENT_EVENT: &str = "taskbar:popup";
const CLOSED_EVENT: &str = "taskbar:popup-closed";
const CLOSE_DELAY: Duration = Duration::from_millis(220);
const CURSOR_EVERY: Duration = Duration::from_millis(60);

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Content {
    kind: String,
    app: Option<DockApp>
}

#[derive(Default)]
struct State {
    kind: Option<String>,
    thumbs: Vec<isize>
}

static STATE: Mutex<Option<State>> = Mutex::new(None);
static GENERATION: AtomicU64 = AtomicU64::new(0);

fn with_state<T>(change: impl FnOnce(&mut State) -> T) -> Option<T> {
    let mut state = STATE.lock().ok()?;
    Some(change(state.get_or_insert_with(State::default)))
}

pub fn create(app: &AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(POPUP_WINDOW) {
        let _ = window.destroy();
    }
    let window = WebviewWindowBuilder::new(app, POPUP_WINDOW, WebviewUrl::App("taskbar/popup".into()))
        .title("Shelly")
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .resizable(false)
        .skip_taskbar(true)
        .always_on_top(true)
        .focused(false)
        .visible(false)
        .inner_size(10.0, 10.0)
        .build()
        .map_err(|error| error.to_string())?;
    let raw = window.hwnd().map_err(|error| error.to_string())?;
    unsafe {
        let style = GetWindowLongPtrW(raw, GWL_EXSTYLE);
        SetWindowLongPtrW(raw, GWL_EXSTYLE, (style | WS_EX_TOOLWINDOW.0 as isize | WS_EX_NOACTIVATE.0 as isize) & !(WS_EX_APPWINDOW.0 as isize));
    }
    apps::ignore(raw.0 as isize);
    Ok(())
}

fn clear_thumbs() {
    let thumbs = with_state(|state| std::mem::take(&mut state.thumbs)).unwrap_or_default();
    for thumb in thumbs {
        let _ = unsafe { DwmUnregisterThumbnail(thumb) };
    }
}

pub fn open(app: &AppHandle, kind: &str, app_id: Option<&str>, anchor_x: f64, anchor_width: f64, width: f64, height: f64) -> Result<(), String> {
    if !matches!(kind, "preview" | "menu" | "shelly") {
        return Err("invalid-input".to_string());
    }
    let target = match app_id {
        Some(id) => Some(dock::snapshot(app).into_iter().find(|item| item.id == id).ok_or_else(|| "missing".to_string())?),
        None => None
    };
    let dock_window = app.get_webview_window(DOCK_WINDOW).ok_or_else(|| "missing".to_string())?;
    let popup = app.get_webview_window(POPUP_WINDOW).ok_or_else(|| "missing".to_string())?;
    let scale = dock_window.scale_factor().map_err(|error| error.to_string())?;
    let origin = dock_window.outer_position().map_err(|error| error.to_string())?;
    let dock_size = dock_window.outer_size().map_err(|error| error.to_string())?;
    let size = PhysicalSize::new((width * scale).round() as u32, (height * scale).round() as u32);
    let center = origin.x as f64 + (anchor_x + anchor_width / 2.0) * scale;
    let left = (center - size.width as f64 / 2.0).max(origin.x as f64).min(origin.x as f64 + dock_size.width as f64 - size.width as f64);
    let top = origin.y as f64 - size.height as f64;
    clear_thumbs();
    GENERATION.fetch_add(1, Ordering::SeqCst);
    with_state(|state| state.kind = Some(kind.to_string()));
    if kind == "preview" {
        let icon = RECT {
            left: (origin.x as f64 + anchor_x * scale).round() as i32,
            top: origin.y,
            right: (origin.x as f64 + (anchor_x + anchor_width) * scale).round() as i32,
            bottom: origin.y + dock_size.height as i32
        };
        let panel = RECT { left: left.round() as i32, top: top.round() as i32, right: (left + size.width as f64).round() as i32, bottom: origin.y };
        follow_cursor(app, vec![icon, panel]);
    }
    if let Ok(raw) = popup.hwnd() {
        unsafe {
            let _ = ShowWindow(raw, SW_HIDE);
        }
    }
    let _ = popup.set_size(size);
    let _ = popup.set_position(PhysicalPosition::new(left.round() as i32, top.round() as i32));
    app.emit_to(POPUP_WINDOW, CONTENT_EVENT, Content { kind: kind.to_string(), app: target }).map_err(|error| error.to_string())
}

fn fit(source: (i32, i32), area: &Thumb, scale: f64) -> RECT {
    let box_width = area.width * scale;
    let box_height = area.height * scale;
    let (source_width, source_height) = (source.0.max(1) as f64, source.1.max(1) as f64);
    let ratio = (box_width / source_width).min(box_height / source_height).min(1.0);
    let (width, height) = (source_width * ratio, source_height * ratio);
    let left = area.x * scale + (box_width - width) / 2.0;
    let top = area.y * scale + (box_height - height) / 2.0;
    RECT { left: left.round() as i32, top: top.round() as i32, right: (left + width).round() as i32, bottom: (top + height).round() as i32 }
}

pub fn ready(app: &AppHandle, thumbs: Vec<Thumb>) -> Result<(), String> {
    let popup = app.get_webview_window(POPUP_WINDOW).ok_or_else(|| "missing".to_string())?;
    let destination = popup.hwnd().map_err(|error| error.to_string())?;
    let scale = popup.scale_factor().map_err(|error| error.to_string())?;
    clear_thumbs();
    let mut registered = Vec::new();
    for area in &thumbs {
        let Ok(raw) = area.window_id.parse::<isize>() else { continue };
        let Ok(thumb) = (unsafe { DwmRegisterThumbnail(destination, apps::hwnd(raw)) }) else { continue };
        let source = unsafe { DwmQueryThumbnailSourceSize(thumb) }.map(|size| (size.cx, size.cy)).unwrap_or((16, 9));
        let properties = DWM_THUMBNAIL_PROPERTIES {
            dwFlags: DWM_TNP_RECTDESTINATION | DWM_TNP_VISIBLE | DWM_TNP_OPACITY | DWM_TNP_SOURCECLIENTAREAONLY,
            rcDestination: fit(source, area, scale),
            opacity: 255,
            fVisible: true.into(),
            fSourceClientAreaOnly: false.into(),
            ..Default::default()
        };
        let _ = unsafe { DwmUpdateThumbnailProperties(thumb, &properties) };
        registered.push(thumb);
    }
    let kind = with_state(|state| {
        state.thumbs = registered;
        state.kind.clone()
    })
    .flatten();
    if kind.is_none() {
        clear_thumbs();
        return Ok(());
    }
    unsafe {
        let _ = SetWindowPos(destination, Some(HWND_TOPMOST), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_SHOWWINDOW);
    }
    if kind.as_deref() != Some("preview") {
        let _ = popup.set_focus();
    }
    Ok(())
}

pub fn close(app: &AppHandle) {
    clear_thumbs();
    GENERATION.fetch_add(1, Ordering::SeqCst);
    let was_open = with_state(|state| state.kind.take().is_some()).unwrap_or(false);
    if let Some(raw) = app.get_webview_window(POPUP_WINDOW).and_then(|popup| popup.hwnd().ok()) {
        unsafe {
            let _ = ShowWindow(raw, SW_HIDE);
        }
    }
    if was_open {
        let _ = app.emit(CLOSED_EVENT, ());
    }
}

fn is_inside(point: &POINT, area: &RECT) -> bool {
    point.x >= area.left && point.x < area.right && point.y >= area.top && point.y < area.bottom
}

fn follow_cursor(app: &AppHandle, areas: Vec<RECT>) {
    let generation = GENERATION.load(Ordering::SeqCst);
    let app = app.clone();
    thread::spawn(move || {
        let mut away = Duration::ZERO;
        while GENERATION.load(Ordering::SeqCst) == generation {
            thread::sleep(CURSOR_EVERY);
            let mut point = POINT::default();
            if unsafe { GetCursorPos(&mut point) }.is_err() {
                continue;
            }
            away = if areas.iter().any(|area| is_inside(&point, area)) { Duration::ZERO } else { away + CURSOR_EVERY };
            if away >= CLOSE_DELAY {
                if GENERATION.load(Ordering::SeqCst) == generation {
                    close(&app);
                }
                return;
            }
        }
    });
}