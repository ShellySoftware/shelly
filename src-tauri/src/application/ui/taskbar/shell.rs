use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::thread;
use std::time::Duration;

use windows::core::{BOOL, PCWSTR};
use windows::Win32::Foundation::{CloseHandle, HWND, LPARAM, RECT, WPARAM};
use windows::Win32::System::Threading::{GetCurrentThreadId, OpenProcess, WaitForSingleObject, INFINITE, PROCESS_SYNCHRONIZE};
use windows::Win32::UI::Input::KeyboardAndMouse::{RegisterHotKey, UnregisterHotKey, MOD_ALT, MOD_CONTROL, MOD_NOREPEAT, MOD_SHIFT};
use windows::Win32::UI::Shell::{SHAppBarMessage, ABE_BOTTOM, ABM_GETSTATE, ABM_NEW, ABM_QUERYPOS, ABM_REMOVE, ABM_SETPOS, ABM_SETSTATE, ABS_AUTOHIDE, APPBARDATA};
use windows::Win32::UI::WindowsAndMessaging::{
    EnumWindows, FindWindowW, GetClassNameW, GetMessageW, GetWindowLongPtrW, IsWindowVisible, PostThreadMessageW, SetWindowLongPtrW, SetWindowPos, ShowWindow, GWL_EXSTYLE, HWND_TOPMOST, MSG,
    SWP_NOACTIVATE, SWP_SHOWWINDOW, SW_HIDE, SW_SHOW, WM_HOTKEY, WM_QUIT, WM_USER, WS_EX_APPWINDOW, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW
};

const PRIMARY_CLASS: &str = "Shell_TrayWnd";
const SECONDARY_CLASS: &str = "Shell_SecondaryTrayWnd";
const KEEP_HIDDEN_EVERY: Duration = Duration::from_millis(600);
const DOCK_CALLBACK: u32 = WM_USER + 0x51;
const RESTORE_HOTKEY: i32 = 0x5348;
const RESTORE_KEY: u32 = b'S' as u32;

#[derive(serde::Serialize, serde::Deserialize)]
struct Marker {
    previous: u32
}

fn wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain(std::iter::once(0)).collect()
}

fn hwnd(raw: isize) -> HWND {
    HWND(raw as *mut core::ffi::c_void)
}

fn class_of(window: HWND) -> String {
    let mut buffer = [0u16; 64];
    let length = unsafe { GetClassNameW(window, &mut buffer) };
    String::from_utf16_lossy(&buffer[..length.max(0) as usize])
}

unsafe extern "system" fn collect_secondary(window: HWND, found: LPARAM) -> BOOL {
    let found = unsafe { &mut *(found.0 as *mut Vec<isize>) };
    if class_of(window) == SECONDARY_CLASS {
        found.push(window.0 as isize);
    }
    BOOL(1)
}

fn primary() -> Option<HWND> {
    let class = wide(PRIMARY_CLASS);
    unsafe { FindWindowW(PCWSTR(class.as_ptr()), PCWSTR::null()) }.ok().filter(|window| !window.is_invalid())
}

fn trays() -> Vec<HWND> {
    let mut found: Vec<isize> = Vec::new();
    unsafe {
        let _ = EnumWindows(Some(collect_secondary), LPARAM(&mut found as *mut Vec<isize> as isize));
    }
    primary().into_iter().chain(found.into_iter().map(hwnd)).collect()
}

fn appbar(window: HWND) -> APPBARDATA {
    APPBARDATA { cbSize: std::mem::size_of::<APPBARDATA>() as u32, hWnd: window, ..Default::default() }
}

fn taskbar_state() -> u32 {
    let Some(window) = primary() else { return 0 };
    let mut data = appbar(window);
    unsafe { SHAppBarMessage(ABM_GETSTATE, &mut data) as u32 }
}

fn set_taskbar_state(state: u32) {
    let Some(window) = primary() else { return };
    let mut data = appbar(window);
    data.lParam = LPARAM(state as isize);
    unsafe {
        SHAppBarMessage(ABM_SETSTATE, &mut data);
    }
}

fn hide_trays() {
    for window in trays() {
        unsafe {
            if IsWindowVisible(window).as_bool() {
                let _ = ShowWindow(window, SW_HIDE);
            }
        }
    }
}

fn show_trays() {
    for window in trays() {
        unsafe {
            let _ = ShowWindow(window, SW_SHOW);
        }
    }
}

pub fn hide_windows_taskbar(marker: &Path) -> Result<u32, String> {
    let previous = match std::fs::read_to_string(marker).ok().and_then(|text| serde_json::from_str::<Marker>(&text).ok()) {
        Some(saved) => saved.previous,
        None => taskbar_state()
    };
    let text = serde_json::to_string(&Marker { previous }).map_err(|error| error.to_string())?;
    std::fs::write(marker, text).map_err(|error| error.to_string())?;
    set_taskbar_state(previous | ABS_AUTOHIDE);
    hide_trays();
    Ok(previous)
}

pub fn restore_windows_taskbar(previous: u32, marker: &Path) {
    set_taskbar_state(previous);
    show_trays();
    let _ = std::fs::remove_file(marker);
}

pub fn restore_from_marker(marker: &Path) -> bool {
    let Some(saved) = std::fs::read_to_string(marker).ok().and_then(|text| serde_json::from_str::<Marker>(&text).ok()) else {
        let _ = std::fs::remove_file(marker);
        return false;
    };
    restore_windows_taskbar(saved.previous, marker);
    true
}

pub fn keep_hidden() -> Arc<AtomicBool> {
    let is_active = Arc::new(AtomicBool::new(true));
    let flag = is_active.clone();
    thread::spawn(move || {
        while flag.load(Ordering::Relaxed) {
            hide_trays();
            thread::sleep(KEEP_HIDDEN_EVERY);
        }
    });
    is_active
}

pub fn dock_rect(left: i32, top: i32, width: i32, height: i32, dock_height: i32) -> RECT {
    RECT { left, top: top + height - dock_height, right: left + width, bottom: top + height }
}

pub fn register_dock(raw: isize, area: RECT) {
    let window = hwnd(raw);
    unsafe {
        let style = GetWindowLongPtrW(window, GWL_EXSTYLE);
        let style = (style | WS_EX_TOOLWINDOW.0 as isize | WS_EX_NOACTIVATE.0 as isize) & !(WS_EX_APPWINDOW.0 as isize);
        SetWindowLongPtrW(window, GWL_EXSTYLE, style);
        let mut data = appbar(window);
        data.uCallbackMessage = DOCK_CALLBACK;
        SHAppBarMessage(ABM_NEW, &mut data);
        let height = area.bottom - area.top;
        data.uEdge = ABE_BOTTOM;
        data.rc = area;
        SHAppBarMessage(ABM_QUERYPOS, &mut data);
        data.rc.top = data.rc.bottom - height;
        SHAppBarMessage(ABM_SETPOS, &mut data);
        let rect = data.rc;
        let _ = SetWindowPos(window, Some(HWND_TOPMOST), rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top, SWP_NOACTIVATE | SWP_SHOWWINDOW);
    }
}

pub fn unregister_dock(raw: isize) {
    let mut data = appbar(hwnd(raw));
    unsafe {
        SHAppBarMessage(ABM_REMOVE, &mut data);
    }
}

pub fn listen_restore_hotkey(on_press: impl Fn() + Send + 'static) -> u32 {
    let (sender, receiver) = std::sync::mpsc::channel();
    thread::spawn(move || {
        let _ = sender.send(unsafe { GetCurrentThreadId() });
        let is_registered = unsafe { RegisterHotKey(None, RESTORE_HOTKEY, MOD_CONTROL | MOD_ALT | MOD_SHIFT | MOD_NOREPEAT, RESTORE_KEY) }.is_ok();
        let mut message = MSG::default();
        while unsafe { GetMessageW(&mut message, None, 0, 0) }.as_bool() {
            if message.message == WM_HOTKEY && message.wParam.0 as i32 == RESTORE_HOTKEY {
                on_press();
            }
        }
        if is_registered {
            let _ = unsafe { UnregisterHotKey(None, RESTORE_HOTKEY) };
        }
    });
    receiver.recv().unwrap_or(0)
}

pub fn stop_listening(thread_id: u32) {
    if thread_id != 0 {
        let _ = unsafe { PostThreadMessageW(thread_id, WM_QUIT, WPARAM(0), LPARAM(0)) };
    }
}

pub fn wait_for_process(pid: u32) {
    let Ok(process) = (unsafe { OpenProcess(PROCESS_SYNCHRONIZE, false, pid) }) else { return };
    unsafe {
        WaitForSingleObject(process, INFINITE);
        let _ = CloseHandle(process);
    }
}