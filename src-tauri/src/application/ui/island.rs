use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;
use std::thread;
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

use crate::application::session::AppState;
use crate::application::settings;

pub const ISLAND_WINDOW: &str = "island";
pub const NAVIGATE_EVENT: &str = "app:navigate";
const HOVER_EVENT: &str = "island:hover";
const CHANGED_EVENT: &str = "island:changed";
const DOCK_EVENT: &str = "island:dock";
const WIDTH: f64 = 560.0;
const HEIGHT: f64 = 720.0;
const TALL_HEIGHT: f64 = 1200.0;
const RING_ROOM: f64 = 10.0;
const BAR_WIDTH: f64 = 420.0;
const TICK: Duration = Duration::from_millis(40);
const FULLSCREEN_EVERY: u32 = 10;

#[derive(Clone, Copy, Deserialize)]
pub struct HitArea {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IslandState {
    pub is_enabled: bool,
    pub is_supported: bool,
    pub is_taskbar: bool
}

#[derive(Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Dock {
    pub edge: &'static str,
    pub side: &'static str,
    pub bar: f64,
    pub is_light: bool,
    pub is_hidden: bool,
    #[serde(skip)]
    pub origin: (i32, i32),
    #[serde(skip)]
    pub height: f64
}

const SCREEN_DOCK: Dock = Dock { edge: "screen", side: "center", bar: 0.0, is_light: false, is_hidden: false, origin: (0, 0), height: HEIGHT };
const MENUBAR_DOCK: Dock = Dock { edge: "menubar", side: "center", bar: 0.0, is_light: false, is_hidden: false, origin: (0, 0), height: HEIGHT };
pub const TRAY_ID: &str = "main";

static HIT: Mutex<Option<HitArea>> = Mutex::new(None);
static DOCK: Mutex<Dock> = Mutex::new(SCREEN_DOCK);
static GENERATION: AtomicU64 = AtomicU64::new(0);
static IS_PAINTED: AtomicBool = AtomicBool::new(false);

pub fn is_supported() -> bool {
    cfg!(any(target_os = "windows", target_os = "macos"))
}

fn is_stored_enabled(app: &AppHandle) -> bool {
    let state = app.state::<AppState>();
    let stored = state.settings.lock().map(|settings| settings.island).unwrap_or(None);
    stored.unwrap_or(true)
}

pub fn state(app: &AppHandle) -> IslandState {
    IslandState { is_enabled: is_supported() && is_stored_enabled(app), is_supported: is_supported(), is_taskbar: cfg!(any(target_os = "windows", target_os = "macos")) }
}

pub fn set(app: &AppHandle, is_enabled: bool) -> Result<IslandState, String> {
    {
        let state = app.state::<AppState>();
        let mut stored = state.settings.lock().map_err(|_| "storage".to_string())?;
        stored.island = Some(is_enabled);
        settings::save(&state.data_dir, &stored)?;
    }
    if is_enabled && is_supported() {
        open(app);
    } else {
        close(app);
    }
    let current = state(app);
    let _ = app.emit(CHANGED_EVENT, current);
    Ok(current)
}

pub fn setup(app: &AppHandle) {
    if state(app).is_enabled {
        open(app);
    }
}

pub fn painted() {
    IS_PAINTED.store(true, Ordering::SeqCst);
}

pub fn set_hit(area: Option<HitArea>) {
    if let Ok(mut hit) = HIT.lock() {
        *hit = area;
    }
}

pub fn dock() -> Dock {
    DOCK.lock().map(|dock| *dock).unwrap_or(SCREEN_DOCK)
}

fn screen_dock(window: &WebviewWindow) -> Dock {
    let Ok(Some(monitor)) = window.primary_monitor() else { return SCREEN_DOCK };
    let scale = monitor.scale_factor();
    let left = monitor.position().x as f64 + (monitor.size().width as f64 - WIDTH * scale) / 2.0;
    Dock { origin: (left.round() as i32, monitor.position().y), ..SCREEN_DOCK }
}

#[cfg(target_os = "windows")]
fn find_dock(window: &WebviewWindow) -> Dock {
    let Some(bar) = taskbar::bar() else { return screen_dock(window) };
    let scale = window.scale_factor().unwrap_or(1.0);
    let rect = bar.rect;
    let monitor = window.primary_monitor().ok().flatten();
    let (screen_left, screen_top, screen_right, screen_bottom) = monitor
        .map(|monitor| (monitor.position().x, monitor.position().y, monitor.position().x + monitor.size().width as i32, monitor.position().y + monitor.size().height as i32))
        .unwrap_or((rect.left, rect.top, rect.right, rect.bottom));
    let width = (BAR_WIDTH * scale).round() as i32;
    let gap = (6.0 * scale).round() as i32;
    let room = match bar.edge {
        taskbar::TOP => screen_bottom - rect.bottom,
        taskbar::LEFT | taskbar::RIGHT => bar.tray.map(|tray| tray.top).unwrap_or(rect.bottom) - gap - screen_top,
        _ => rect.top - screen_top
    } + rect.bottom.min(screen_bottom) - rect.top.max(screen_top);
    let height = ((TALL_HEIGHT * scale).round() as i32).min(room.max((HEIGHT * scale).round() as i32 / 2));
    let ring = (RING_ROOM * scale).round() as i32;
    let visible = |from: i32, to: i32, min: i32, max: i32| to.min(max) - from.max(min);
    let (edge, thickness, is_hidden, origin) = match bar.edge {
        taskbar::LEFT => ("left", rect.right - rect.left, visible(rect.left, rect.right, screen_left, screen_right) < gap, (rect.left, bar.tray.map(|tray| tray.top).unwrap_or(rect.bottom) - gap - height)),
        taskbar::RIGHT => ("right", rect.right - rect.left, visible(rect.left, rect.right, screen_left, screen_right) < gap, (rect.right - width, bar.tray.map(|tray| tray.top).unwrap_or(rect.bottom) - gap - height)),
        taskbar::TOP => ("top", rect.bottom - rect.top, visible(rect.top, rect.bottom, screen_top, screen_bottom) < gap, (0, rect.top)),
        _ => ("bottom", rect.bottom - rect.top, visible(rect.top, rect.bottom, screen_top, screen_bottom) < gap, (0, rect.bottom - height))
    };
    let side = if edge == "left" || edge == "right" { "end" } else if taskbar::is_centered() { "start" } else { "end" };
    let origin = if edge == "top" || edge == "bottom" {
        let x = if side == "start" {
            rect.left + ((if taskbar::has_widgets() { 176.0 } else { 10.0 }) * scale).round() as i32 - ring
        } else {
            bar.tray.map(|tray| tray.left).unwrap_or(rect.right - (220.0 * scale).round() as i32) - gap - width + ring
        };
        (x, origin.1)
    } else {
        origin
    };
    Dock { edge, side, bar: (thickness as f64 / scale).round(), is_light: taskbar::is_light(), is_hidden, origin, height: height as f64 / scale }
}

#[cfg(not(target_os = "windows"))]
fn find_dock(window: &WebviewWindow) -> Dock {
    screen_dock(window)
}

fn apply_dock(app: &AppHandle, window: &WebviewWindow, next: Dock) {
    let previous = dock();
    if let Ok(mut current) = DOCK.lock() {
        *current = next;
    }
    if previous.edge != next.edge || (previous.height - next.height).abs() > 0.5 {
        let width = if next.edge == "screen" { WIDTH } else { BAR_WIDTH };
        let _ = window.set_size(tauri::LogicalSize::new(width, next.height));
    }
    if previous.origin != next.origin || previous.edge != next.edge {
        let _ = window.set_position(PhysicalPosition::new(next.origin.0, next.origin.1));
    }
    if previous != next {
        let _ = app.emit_to(ISLAND_WINDOW, DOCK_EVENT, next);
    }
}

#[cfg(target_os = "windows")]
static ISLAND_HANDLE: std::sync::atomic::AtomicIsize = std::sync::atomic::AtomicIsize::new(0);

#[cfg(target_os = "windows")]
fn raise(handle: isize) {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::UI::WindowsAndMessaging::{SetWindowPos, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOOWNERZORDER, SWP_NOSIZE};
    if handle == 0 {
        return;
    }
    unsafe {
        let _ = SetWindowPos(HWND(handle as *mut _), Some(HWND_TOPMOST), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
    }
}

#[cfg(target_os = "windows")]
fn keep_on_top(window: &WebviewWindow) {
    let Ok(handle) = window.hwnd() else { return };
    ISLAND_HANDLE.store(handle.0 as isize, Ordering::SeqCst);
    raise(handle.0 as isize);
    watch_z_order();
}

#[cfg(target_os = "windows")]
fn watch_z_order() {
    use std::sync::Once;
    use windows::Win32::Foundation::HWND;
    use windows::Win32::UI::Accessibility::{SetWinEventHook, HWINEVENTHOOK};
    use windows::Win32::UI::WindowsAndMessaging::{DispatchMessageW, GetMessageW, TranslateMessage, EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_MINIMIZEEND, MSG, WINEVENT_OUTOFCONTEXT};

    static STARTED: Once = Once::new();

    unsafe extern "system" fn on_event(_hook: HWINEVENTHOOK, _event: u32, _window: HWND, _object: i32, _child: i32, _thread: u32, _time: u32) {
        raise(ISLAND_HANDLE.load(Ordering::SeqCst));
    }

    STARTED.call_once(|| {
        thread::spawn(|| unsafe {
            let hook = SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_MINIMIZEEND, None, Some(on_event), 0, 0, WINEVENT_OUTOFCONTEXT);
            if hook.is_invalid() {
                return;
            }
            let mut message = MSG::default();
            while GetMessageW(&mut message, None, 0, 0).as_bool() {
                let _ = TranslateMessage(&message);
                DispatchMessageW(&message);
            }
        });
    });
}

#[cfg(not(target_os = "windows"))]
fn keep_on_top(_window: &WebviewWindow) {}

#[cfg(target_os = "windows")]
mod taskbar {
    use windows::core::{w, PCWSTR};
    use windows::Win32::Foundation::RECT;
    use windows::Win32::System::Registry::{RegGetValueW, HKEY, HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE, RRF_RT_REG_DWORD, RRF_RT_REG_SZ};
    use windows::Win32::UI::Shell::{SHAppBarMessage, ABM_GETTASKBARPOS, APPBARDATA};
    use windows::Win32::UI::WindowsAndMessaging::{FindWindowExW, FindWindowW, GetWindowRect};

    pub const LEFT: u32 = 0;
    pub const TOP: u32 = 1;
    pub const RIGHT: u32 = 2;

    const ADVANCED: PCWSTR = w!("Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced");

    pub struct Bar {
        pub rect: RECT,
        pub tray: Option<RECT>,
        pub edge: u32
    }

    pub fn bar() -> Option<Bar> {
        unsafe {
            let window = FindWindowW(w!("Shell_TrayWnd"), PCWSTR::null()).ok()?;
            let mut rect = RECT::default();
            GetWindowRect(window, &mut rect).ok()?;
            let mut data = APPBARDATA { cbSize: std::mem::size_of::<APPBARDATA>() as u32, ..Default::default() };
            SHAppBarMessage(ABM_GETTASKBARPOS, &mut data);
            let tray = FindWindowExW(Some(window), None, w!("TrayNotifyWnd"), PCWSTR::null()).ok().and_then(|tray| {
                let mut area = RECT::default();
                GetWindowRect(tray, &mut area).ok().map(|_| area)
            });
            Some(Bar { rect, tray, edge: data.uEdge })
        }
    }

    fn dword(root: HKEY, key: PCWSTR, name: PCWSTR) -> Option<u32> {
        let mut value = 0u32;
        let mut size = std::mem::size_of::<u32>() as u32;
        let result = unsafe { RegGetValueW(root, key, name, RRF_RT_REG_DWORD, None, Some(&mut value as *mut u32 as *mut _), Some(&mut size)) };
        result.is_ok().then_some(value)
    }

    fn build() -> u32 {
        let mut buffer = [0u16; 32];
        let mut size = (buffer.len() * 2) as u32;
        let result = unsafe { RegGetValueW(HKEY_LOCAL_MACHINE, w!("SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion"), w!("CurrentBuildNumber"), RRF_RT_REG_SZ, None, Some(buffer.as_mut_ptr() as *mut _), Some(&mut size)) };
        if result.is_err() {
            return 0;
        }
        String::from_utf16_lossy(&buffer).trim_end_matches('\0').parse().unwrap_or(0)
    }

    pub fn is_centered() -> bool {
        build() >= 22000 && dword(HKEY_CURRENT_USER, ADVANCED, w!("TaskbarAl")).unwrap_or(1) == 1
    }

    pub fn has_widgets() -> bool {
        build() >= 22000 && dword(HKEY_CURRENT_USER, ADVANCED, w!("TaskbarDa")).unwrap_or(1) == 1
    }

    pub fn is_light() -> bool {
        dword(HKEY_CURRENT_USER, w!("Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize"), w!("SystemUsesLightTheme")).unwrap_or(0) == 1
    }
}

fn open(app: &AppHandle) {
    if app.get_webview_window(ISLAND_WINDOW).is_some() {
        return;
    }
    let is_menubar = cfg!(target_os = "macos");
    IS_PAINTED.store(false, Ordering::SeqCst);
    let built = WebviewWindowBuilder::new(app, ISLAND_WINDOW, WebviewUrl::App("island".into()))
        .title("Shelly")
        .inner_size(if is_menubar { WIDTH } else { BAR_WIDTH }, HEIGHT)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .focused(false)
        .focusable(is_menubar)
        .visible(false)
        .build();
    let Ok(window) = built else { return };
    if is_menubar {
        if let Ok(mut current) = DOCK.lock() {
            *current = MENUBAR_DOCK;
        }
        let handle = app.clone();
        let watched = window.clone();
        window.on_window_event(move |event| {
            if let tauri::WindowEvent::Focused(false) = event {
                let _ = watched.hide();
                let _ = handle.emit_to(ISLAND_WINDOW, HOVER_EVENT, false);
            }
        });
        return;
    }
    if let Ok(mut current) = DOCK.lock() {
        *current = SCREEN_DOCK;
    }
    let first = find_dock(&window);
    if let Ok(mut current) = DOCK.lock() {
        *current = Dock { edge: first.edge, ..SCREEN_DOCK };
    }
    apply_dock(app, &window, first);
    let _ = window.set_position(PhysicalPosition::new(first.origin.0, first.origin.1));
    let _ = window.set_ignore_cursor_events(true);
    set_hit(None);
    let generation = GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
    watch(app.clone(), generation);
}

pub fn is_menubar(app: &AppHandle) -> bool {
    cfg!(target_os = "macos") && app.get_webview_window(ISLAND_WINDOW).is_some()
}

pub fn toggle_menubar(app: &AppHandle, rect: tauri::Rect) {
    let Some(window) = app.get_webview_window(ISLAND_WINDOW) else { return };
    if window.is_visible().unwrap_or(false) {
        let _ = window.hide();
        let _ = app.emit_to(ISLAND_WINDOW, HOVER_EVENT, false);
        return;
    }
    let scale = window.scale_factor().unwrap_or(1.0);
    let position = rect.position.to_physical::<f64>(scale);
    let size = rect.size.to_physical::<f64>(scale);
    let width = WIDTH * scale;
    let mut left = position.x + size.width / 2.0 - width / 2.0;
    if let Ok(Some(monitor)) = window.current_monitor().or_else(|_| window.primary_monitor()) {
        let min = monitor.position().x as f64 + 8.0 * scale;
        let max = monitor.position().x as f64 + monitor.size().width as f64 - width - 8.0 * scale;
        left = left.clamp(min, max.max(min));
    }
    let top = position.y + size.height + 4.0 * scale;
    let _ = window.set_position(PhysicalPosition::new(left.round() as i32, top.round() as i32));
    let _ = window.show();
    let _ = window.set_focus();
    let _ = app.emit_to(ISLAND_WINDOW, HOVER_EVENT, true);
}

pub fn set_title(app: &AppHandle, title: Option<String>) {
    if !cfg!(target_os = "macos") {
        return;
    }
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let _ = tray.set_title(title);
    }
}

fn close(app: &AppHandle) {
    set_title(app, None);
    GENERATION.fetch_add(1, Ordering::SeqCst);
    #[cfg(target_os = "windows")]
    ISLAND_HANDLE.store(0, Ordering::SeqCst);
    set_hit(None);
    if let Some(window) = app.get_webview_window(ISLAND_WINDOW) {
        let _ = window.destroy();
    }
}

fn is_inside(app: &AppHandle, window: &WebviewWindow) -> bool {
    let Some(area) = HIT.lock().ok().and_then(|hit| *hit) else { return false };
    let (Ok(cursor), Ok(origin), Ok(scale)) = (app.cursor_position(), window.outer_position(), window.scale_factor()) else { return false };
    let x = (cursor.x - origin.x as f64) / scale;
    let y = (cursor.y - origin.y as f64) / scale;
    x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height
}

fn watch(app: AppHandle, generation: u64) {
    thread::spawn(move || {
        let mut was_inside = false;
        let mut was_hidden = true;
        let mut was_shown = false;
        let mut tick = 0u32;
        while GENERATION.load(Ordering::SeqCst) == generation {
            thread::sleep(TICK);
            let Some(window) = app.get_webview_window(ISLAND_WINDOW) else { return };
            let is_waiting = !was_shown && IS_PAINTED.load(Ordering::SeqCst) && tick % FULLSCREEN_EVERY != 0;
            if tick % FULLSCREEN_EVERY == 0 || is_waiting {
                let next = find_dock(&window);
                apply_dock(&app, &window, next);
                let is_hidden = !IS_PAINTED.load(Ordering::SeqCst) || is_fullscreen_busy() || next.is_hidden;
                if !is_hidden {
                    keep_on_top(&window);
                }
                if is_hidden != was_hidden {
                    was_hidden = is_hidden;
                    was_shown = was_shown || !is_hidden;
                    let _ = if is_hidden { window.hide() } else { window.show() };
                }
            }
            tick = tick.wrapping_add(1);
            let is_now_inside = !was_hidden && is_inside(&app, &window);
            if is_now_inside != was_inside {
                was_inside = is_now_inside;
                let _ = window.set_ignore_cursor_events(!is_now_inside);
                let _ = app.emit_to(ISLAND_WINDOW, HOVER_EVENT, is_now_inside);
            }
        }
    });
}

#[cfg(target_os = "windows")]
fn is_fullscreen_busy() -> bool {
    use windows::Win32::UI::Shell::{SHQueryUserNotificationState, QUNS_BUSY, QUNS_PRESENTATION_MODE, QUNS_RUNNING_D3D_FULL_SCREEN};
    match unsafe { SHQueryUserNotificationState() } {
        Ok(state) => state == QUNS_BUSY || state == QUNS_RUNNING_D3D_FULL_SCREEN || state == QUNS_PRESENTATION_MODE,
        Err(_) => false
    }
}

#[cfg(not(target_os = "windows"))]
fn is_fullscreen_busy() -> bool {
    false
}

pub fn open_main(app: &AppHandle, path: Option<String>) {
    if is_menubar(app) {
        if let Some(window) = app.get_webview_window(ISLAND_WINDOW) {
            let _ = window.hide();
        }
    }
    crate::application::ui::tray::show_main_window(app);
    if let Some(path) = path {
        let _ = app.emit_to(crate::MAIN_WINDOW, NAVIGATE_EVENT, path);
    }
}