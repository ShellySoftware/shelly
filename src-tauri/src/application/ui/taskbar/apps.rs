use std::collections::HashMap;
use std::path::Path;
use std::sync::Mutex;

use base64::Engine;
use serde::Serialize;
use windows::core::{BOOL, PCWSTR, PWSTR};
use windows::Win32::Foundation::{CloseHandle, HWND, LPARAM, WPARAM};
use windows::Win32::Graphics::Dwm::{DwmGetWindowAttribute, DWMWA_CLOAKED};
use windows::Win32::Graphics::Gdi::{DeleteObject, GetDC, GetDIBits, ReleaseDC, BITMAPINFO, BITMAPINFOHEADER, BI_RGB, DIB_RGB_COLORS, HGDIOBJ};
use windows::Win32::Storage::FileSystem::{GetFileVersionInfoSizeW, GetFileVersionInfoW, VerQueryValueW};
use windows::Win32::System::Threading::{OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION};
use windows::Win32::UI::WindowsAndMessaging::{
    DestroyIcon, EnumChildWindows, EnumWindows, GetForegroundWindow, GetIconInfo, GetWindow, GetWindowLongW, GetWindowTextLengthW, GetWindowTextW, GetWindowThreadProcessId, IsIconic, IsWindowVisible, PostMessageW,
    PrivateExtractIconsW, SetForegroundWindow, ShowWindow, GWL_EXSTYLE, GW_OWNER, HICON, ICONINFO, SW_MINIMIZE, SW_RESTORE, WM_CLOSE, WS_EX_APPWINDOW, WS_EX_TOOLWINDOW
};

const ICON_SIZE: i32 = 48;
const FRAME_HOST: &str = "applicationframehost.exe";

static SEEN: Mutex<Vec<isize>> = Mutex::new(Vec::new());
static IGNORED: Mutex<Vec<isize>> = Mutex::new(Vec::new());

pub fn ignore(raw: isize) {
    if let Ok(mut ignored) = IGNORED.lock() {
        ignored.push(raw);
    }
}

#[derive(Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockWindow {
    pub id: String,
    pub title: String,
    pub is_minimized: bool,
    pub is_active: bool
}

#[derive(Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockApp {
    pub id: String,
    pub name: String,
    pub icon: Option<String>,
    pub windows: Vec<DockWindow>,
    pub is_pinned: bool,
    pub is_active: bool
}

pub struct OpenWindow {
    pub hwnd: isize,
    pub path: String,
    pub title: String,
    pub is_minimized: bool
}

pub fn hwnd(raw: isize) -> HWND {
    HWND(raw as *mut core::ffi::c_void)
}

fn wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain(std::iter::once(0)).collect()
}

pub fn app_id(path: &str) -> String {
    path.to_lowercase()
}

fn title_of(window: HWND) -> String {
    let length = unsafe { GetWindowTextLengthW(window) };
    if length <= 0 {
        return String::new();
    }
    let mut buffer = vec![0u16; length as usize + 1];
    let copied = unsafe { GetWindowTextW(window, &mut buffer) };
    String::from_utf16_lossy(&buffer[..copied.max(0) as usize])
}

fn is_cloaked(window: HWND) -> bool {
    let mut cloaked: u32 = 0;
    let result = unsafe { DwmGetWindowAttribute(window, DWMWA_CLOAKED, &mut cloaked as *mut u32 as *mut _, std::mem::size_of::<u32>() as u32) };
    result.is_ok() && cloaked != 0
}

fn is_app_window(window: HWND) -> bool {
    unsafe {
        if !IsWindowVisible(window).as_bool() || is_cloaked(window) {
            return false;
        }
        let style = GetWindowLongW(window, GWL_EXSTYLE) as u32;
        let is_app = style & WS_EX_APPWINDOW.0 != 0;
        let has_owner = GetWindow(window, GW_OWNER).is_ok_and(|owner| !owner.is_invalid());
        if style & WS_EX_TOOLWINDOW.0 != 0 && !is_app {
            return false;
        }
        is_app || !has_owner
    }
}

fn store_app_path(frame: HWND, frame_path: &str) -> Option<String> {
    let mut children: Vec<isize> = Vec::new();
    unsafe {
        let _ = EnumChildWindows(Some(frame), Some(collect), LPARAM(&mut children as *mut Vec<isize> as isize));
    }
    children.into_iter().filter_map(|child| own_process_path(hwnd(child))).find(|path| !path.eq_ignore_ascii_case(frame_path))
}

fn process_path(window: HWND) -> Option<String> {
    let path = own_process_path(window)?;
    if path.to_lowercase().ends_with(FRAME_HOST) {
        return store_app_path(window, &path).or(Some(path));
    }
    Some(path)
}

fn own_process_path(window: HWND) -> Option<String> {
    let mut pid = 0u32;
    unsafe { GetWindowThreadProcessId(window, Some(&mut pid)) };
    if pid == 0 {
        return None;
    }
    let process = unsafe { OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) }.ok()?;
    let mut buffer = vec![0u16; 1024];
    let mut size = buffer.len() as u32;
    let result = unsafe { QueryFullProcessImageNameW(process, PROCESS_NAME_WIN32, PWSTR(buffer.as_mut_ptr()), &mut size) };
    unsafe {
        let _ = CloseHandle(process);
    }
    result.ok()?;
    Some(String::from_utf16_lossy(&buffer[..size as usize]))
}

unsafe extern "system" fn collect(window: HWND, found: LPARAM) -> BOOL {
    let found = unsafe { &mut *(found.0 as *mut Vec<isize>) };
    found.push(window.0 as isize);
    BOOL(1)
}

pub fn open_windows() -> Vec<OpenWindow> {
    let mut all: Vec<isize> = Vec::new();
    unsafe {
        let _ = EnumWindows(Some(collect), LPARAM(&mut all as *mut Vec<isize> as isize));
    }
    let mut found: Vec<OpenWindow> = all
        .into_iter()
        .filter_map(|raw| {
            if IGNORED.lock().is_ok_and(|ignored| ignored.contains(&raw)) {
                return None;
            }
            let window = hwnd(raw);
            if !is_app_window(window) {
                return None;
            }
            let title = title_of(window);
            if title.is_empty() {
                return None;
            }
            let path = process_path(window)?;
            Some(OpenWindow { hwnd: raw, path, title, is_minimized: unsafe { IsIconic(window) }.as_bool() })
        })
        .collect();
    if let Ok(mut seen) = SEEN.lock() {
        seen.retain(|raw| found.iter().any(|window| window.hwnd == *raw));
        for window in &found {
            if !seen.contains(&window.hwnd) {
                seen.push(window.hwnd);
            }
        }
        found.sort_by_key(|window| seen.iter().position(|raw| *raw == window.hwnd).unwrap_or(usize::MAX));
    }
    found
}

pub fn foreground() -> isize {
    unsafe { GetForegroundWindow() }.0 as isize
}

pub fn display_name(path: &str) -> String {
    description(path).filter(|name| !name.trim().is_empty()).unwrap_or_else(|| Path::new(path).file_stem().map(|stem| stem.to_string_lossy().to_string()).unwrap_or_default())
}

fn description(path: &str) -> Option<String> {
    let file = wide(path);
    let size = unsafe { GetFileVersionInfoSizeW(PCWSTR(file.as_ptr()), None) };
    if size == 0 {
        return None;
    }
    let mut data = vec![0u8; size as usize];
    unsafe { GetFileVersionInfoW(PCWSTR(file.as_ptr()), None, size, data.as_mut_ptr() as *mut _) }.ok()?;
    let mut translation: *mut core::ffi::c_void = std::ptr::null_mut();
    let mut length = 0u32;
    let key = wide("\\VarFileInfo\\Translation");
    let has_translation = unsafe { VerQueryValueW(data.as_ptr() as *const _, PCWSTR(key.as_ptr()), &mut translation, &mut length) }.as_bool();
    let codes: Vec<String> = if has_translation && length >= 4 {
        let pair = unsafe { std::slice::from_raw_parts(translation as *const u16, 2) };
        vec![format!("{:04x}{:04x}", pair[0], pair[1]), "040904b0".to_string(), "040904e4".to_string()]
    } else {
        vec!["040904b0".to_string(), "040904e4".to_string()]
    };
    codes.into_iter().find_map(|code| {
        let key = wide(&format!("\\StringFileInfo\\{code}\\FileDescription"));
        let mut value: *mut core::ffi::c_void = std::ptr::null_mut();
        let mut length = 0u32;
        let found = unsafe { VerQueryValueW(data.as_ptr() as *const _, PCWSTR(key.as_ptr()), &mut value, &mut length) }.as_bool();
        if !found || length == 0 {
            return None;
        }
        let text = unsafe { std::slice::from_raw_parts(value as *const u16, length as usize) };
        Some(String::from_utf16_lossy(text).trim_end_matches('\0').trim().to_string())
    })
}

pub fn icon(path: &str) -> Option<String> {
    let mut name = [0u16; 260];
    let encoded: Vec<u16> = path.encode_utf16().collect();
    if encoded.len() >= name.len() {
        return None;
    }
    name[..encoded.len()].copy_from_slice(&encoded);
    let mut icons = [HICON::default()];
    let count = unsafe { PrivateExtractIconsW(&name, 0, ICON_SIZE, ICON_SIZE, Some(&mut icons), None, 0) };
    if count == 0 || count == u32::MAX || icons[0].is_invalid() {
        return None;
    }
    let pixels = icon_pixels(icons[0]);
    unsafe {
        let _ = DestroyIcon(icons[0]);
    }
    let pixels = pixels?;
    let mut png = Vec::new();
    {
        let mut encoder = png::Encoder::new(&mut png, ICON_SIZE as u32, ICON_SIZE as u32);
        encoder.set_color(png::ColorType::Rgba);
        encoder.set_depth(png::BitDepth::Eight);
        let mut writer = encoder.write_header().ok()?;
        writer.write_image_data(&pixels).ok()?;
    }
    Some(format!("data:image/png;base64,{}", base64::engine::general_purpose::STANDARD.encode(png)))
}

fn icon_pixels(icon: HICON) -> Option<Vec<u8>> {
    let mut info = ICONINFO::default();
    unsafe { GetIconInfo(icon, &mut info) }.ok()?;
    let mut header = BITMAPINFO {
        bmiHeader: BITMAPINFOHEADER {
            biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
            biWidth: ICON_SIZE,
            biHeight: -ICON_SIZE,
            biPlanes: 1,
            biBitCount: 32,
            biCompression: BI_RGB.0,
            ..Default::default()
        },
        ..Default::default()
    };
    let mut pixels = vec![0u8; (ICON_SIZE * ICON_SIZE * 4) as usize];
    let screen = unsafe { GetDC(None) };
    let lines = unsafe { GetDIBits(screen, info.hbmColor, 0, ICON_SIZE as u32, Some(pixels.as_mut_ptr() as *mut _), &mut header, DIB_RGB_COLORS) };
    unsafe {
        ReleaseDC(None, screen);
        let _ = DeleteObject(HGDIOBJ(info.hbmColor.0));
        let _ = DeleteObject(HGDIOBJ(info.hbmMask.0));
    }
    if lines == 0 {
        return None;
    }
    let has_alpha = pixels.chunks(4).any(|pixel| pixel[3] != 0);
    for pixel in pixels.chunks_mut(4) {
        pixel.swap(0, 2);
        if !has_alpha {
            pixel[3] = 255;
        }
    }
    Some(pixels)
}

pub fn build(windows: &[OpenWindow], pinned: &[String], order: &mut Vec<String>, names: &mut HashMap<String, (String, Option<String>)>) -> Vec<DockApp> {
    let active = foreground();
    let pinned_ids: Vec<String> = pinned.iter().map(|path| app_id(path)).collect();
    let mut paths: HashMap<String, String> = pinned.iter().map(|path| (app_id(path), path.clone())).collect();
    for window in windows {
        let id = app_id(&window.path);
        paths.entry(id.clone()).or_insert_with(|| window.path.clone());
        if !pinned_ids.contains(&id) && !order.contains(&id) {
            order.push(id);
        }
    }
    order.retain(|id| !pinned_ids.contains(id) && windows.iter().any(|window| app_id(&window.path) == *id));
    pinned_ids
        .iter()
        .chain(order.iter())
        .filter_map(|id| {
            let path = paths.get(id)?;
            let (name, icon) = names.entry(id.clone()).or_insert_with(|| (display_name(path), icon(path))).clone();
            let own: Vec<&OpenWindow> = windows.iter().filter(|window| app_id(&window.path) == *id).collect();
            Some(DockApp {
                id: id.clone(),
                name,
                icon,
                is_pinned: pinned_ids.contains(id),
                is_active: own.iter().any(|window| window.hwnd == active),
                windows: own.iter().map(|window| DockWindow { id: window.hwnd.to_string(), title: window.title.clone(), is_minimized: window.is_minimized, is_active: window.hwnd == active }).collect()
            })
        })
        .collect()
}

pub fn activate(windows: &[OpenWindow]) -> bool {
    if windows.is_empty() {
        return false;
    }
    let active = foreground();
    let position = windows.iter().position(|window| window.hwnd == active);
    let target = match position {
        Some(index) if windows.len() == 1 => {
            unsafe {
                let _ = ShowWindow(hwnd(windows[index].hwnd), SW_MINIMIZE);
            }
            return true;
        }
        Some(index) => &windows[(index + 1) % windows.len()],
        None => &windows[0]
    };
    let window = hwnd(target.hwnd);
    unsafe {
        if target.is_minimized {
            let _ = ShowWindow(window, SW_RESTORE);
        }
        let _ = SetForegroundWindow(window);
    }
    true
}

pub fn focus(window: &OpenWindow) {
    let target = hwnd(window.hwnd);
    unsafe {
        if IsIconic(target).as_bool() {
            let _ = ShowWindow(target, SW_RESTORE);
        }
        let _ = SetForegroundWindow(target);
    }
}

pub fn close(windows: &[OpenWindow]) {
    for window in windows {
        unsafe {
            let _ = PostMessageW(Some(hwnd(window.hwnd)), WM_CLOSE, WPARAM(0), LPARAM(0));
        }
    }
}

pub fn launch(path: &str) -> bool {
    let mut command = std::process::Command::new(path);
    if let Some(folder) = Path::new(path).parent() {
        command.current_dir(folder);
    }
    command.spawn().is_ok()
}