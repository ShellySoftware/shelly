use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Emitter, Manager, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

const PAYLOAD: &[u8] = include_bytes!(env!("SHELLY_PAYLOAD"));
const VERSION: &str = env!("SHELLY_VERSION");
const PRODUCT: &str = "Shelly";
const APP_IDENTIFIER: &str = "app.shelly.desktop";
const SETTINGS_FILE: &str = "settings.json";
const PROGRESS_EVENT: &str = "setup:progress";
const INSTALLED_FACTOR: u64 = 3;
const DEFAULT_BINARY: &str = "shelly.exe";
#[cfg(windows)]
const UNINSTALL_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Uninstall\Shelly";
#[cfg(windows)]
const RUN_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
#[cfg(windows)]
const APPROVED_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run";
#[cfg(windows)]
const AUTOSTART_ARGUMENT: &str = "--autostart";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Defaults {
    path: String,
    language: String,
    version: String,
    needed_bytes: u64,
    free_bytes: Option<u64>,
    is_installed: bool,
    has_payload: bool
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Choice {
    path: String,
    language: String,
    is_autostart: bool,
    is_shortcut: bool
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Progress {
    step: &'static str,
    percent: u32
}

fn language_of(locale: &str) -> &'static str {
    let lower = locale.to_lowercase();
    if lower.starts_with("ru") || lower.starts_with("uk") || lower.starts_with("be") {
        "ru"
    } else {
        "en"
    }
}

fn folder_for(picked: &Path) -> PathBuf {
    let is_named = picked.file_name().map(|name| name.to_string_lossy().eq_ignore_ascii_case(PRODUCT)).unwrap_or(false);
    if is_named {
        picked.to_path_buf()
    } else {
        picked.join(PRODUCT)
    }
}

fn existing_ancestor(path: &Path) -> Option<PathBuf> {
    path.ancestors().find(|item| item.exists()).map(Path::to_path_buf)
}

#[cfg(windows)]
fn free_bytes(path: &Path) -> Option<u64> {
    use windows::core::HSTRING;
    use windows::Win32::Storage::FileSystem::GetDiskFreeSpaceExW;
    let folder = existing_ancestor(path)?;
    let mut free = 0u64;
    unsafe { GetDiskFreeSpaceExW(&HSTRING::from(folder.as_os_str()), Some(&mut free), None, None) }.ok()?;
    Some(free)
}

#[cfg(not(windows))]
fn free_bytes(_path: &Path) -> Option<u64> {
    None
}

#[cfg(windows)]
fn installed() -> Option<(PathBuf, String)> {
    use winreg::enums::HKEY_CURRENT_USER;
    let key = winreg::RegKey::predef(HKEY_CURRENT_USER).open_subkey(UNINSTALL_KEY).ok()?;
    let location: String = key.get_value("InstallLocation").ok()?;
    let binary: String = key.get_value("MainBinaryName").unwrap_or_else(|_| DEFAULT_BINARY.to_string());
    let location = location.trim_matches('"').to_string();
    if location.is_empty() {
        return None;
    }
    Some((PathBuf::from(location), binary))
}

#[cfg(not(windows))]
fn installed() -> Option<(PathBuf, String)> {
    None
}

fn default_folder(app: &AppHandle) -> PathBuf {
    if let Some((location, _)) = installed() {
        return location;
    }
    app.path().local_data_dir().map(|folder| folder.join(PRODUCT)).unwrap_or_else(|_| PathBuf::from(PRODUCT))
}

#[tauri::command]
pub fn setup_defaults(app: AppHandle) -> Defaults {
    let path = default_folder(&app);
    Defaults {
        free_bytes: free_bytes(&path),
        path: path.display().to_string(),
        language: language_of(&sys_locale::get_locale().unwrap_or_default()).to_string(),
        version: VERSION.to_string(),
        needed_bytes: PAYLOAD.len() as u64 * INSTALLED_FACTOR,
        is_installed: installed().is_some(),
        has_payload: !PAYLOAD.is_empty()
    }
}

#[tauri::command]
pub fn setup_free_space(path: String) -> Option<u64> {
    free_bytes(Path::new(&path))
}

#[tauri::command]
pub async fn setup_pick_folder(window: WebviewWindow, title: String) -> Option<String> {
    let picked = window.dialog().file().set_parent(&window).set_title(title).blocking_pick_folder()?;
    let folder = picked.into_path().ok()?;
    Some(folder_for(&folder).display().to_string())
}

fn same_folder(left: &Path, right: &Path) -> bool {
    let clean = |path: &Path| path.display().to_string().trim_end_matches(['\\', '/']).to_lowercase();
    clean(left) == clean(right)
}

fn check_writable(folder: &Path) -> Result<(), String> {
    std::fs::create_dir_all(folder).map_err(|_| "not-writable".to_string())?;
    let probe = folder.join(".shelly-setup-probe");
    std::fs::write(&probe, b"").map_err(|_| "not-writable".to_string())?;
    let _ = std::fs::remove_file(probe);
    Ok(())
}

fn save_language(app: &AppHandle, language: &str) -> Result<(), String> {
    let folder = app.path().config_dir().map_err(|error| error.to_string())?.join(APP_IDENTIFIER);
    std::fs::create_dir_all(&folder).map_err(|error| error.to_string())?;
    let file = folder.join(SETTINGS_FILE);
    let mut settings = std::fs::read_to_string(&file)
        .ok()
        .and_then(|text| serde_json::from_str::<serde_json::Value>(&text).ok())
        .filter(serde_json::Value::is_object)
        .unwrap_or_else(|| serde_json::json!({}));
    settings["language"] = serde_json::Value::String(language.to_string());
    let text = serde_json::to_string_pretty(&settings).map_err(|error| error.to_string())?;
    std::fs::write(file, text).map_err(|error| error.to_string())
}

#[cfg(windows)]
fn set_autostart(exe: &Path, is_enabled: bool) -> Result<(), String> {
    use winreg::enums::{HKEY_CURRENT_USER, KEY_SET_VALUE};
    let user = winreg::RegKey::predef(HKEY_CURRENT_USER);
    let (run, _) = user.create_subkey(RUN_KEY).map_err(|error| error.to_string())?;
    if is_enabled {
        run.set_value(PRODUCT, &format!("\"{}\" {AUTOSTART_ARGUMENT}", exe.display())).map_err(|error| error.to_string())?;
        if let Ok(approved) = user.open_subkey_with_flags(APPROVED_KEY, KEY_SET_VALUE) {
            let _ = approved.delete_value(PRODUCT);
        }
    } else {
        let _ = run.delete_value(PRODUCT);
    }
    Ok(())
}

#[cfg(windows)]
fn run_setup(app: &AppHandle, setup: &Path, folder: &Path, is_update: bool) -> Result<(), String> {
    use std::os::windows::process::CommandExt;
    const NO_WINDOW: u32 = 0x0800_0000;
    let mut command = std::process::Command::new(setup);
    command.arg("/S");
    if is_update {
        command.arg("/UPDATE");
    }
    command.raw_arg(format!("/D={}", folder.display()));
    command.creation_flags(NO_WINDOW);
    let mut child = command.spawn().map_err(|_| "setup-failed".to_string())?;
    let mut percent = 8f64;
    loop {
        if let Some(status) = child.try_wait().map_err(|_| "setup-failed".to_string())? {
            return if status.success() { Ok(()) } else { Err(format!("setup-failed:{}", status.code().unwrap_or(-1))) };
        }
        percent += (82.0 - percent) * 0.04;
        let _ = app.emit(PROGRESS_EVENT, Progress { step: "copy", percent: percent as u32 });
        std::thread::sleep(std::time::Duration::from_millis(150));
    }
}

#[cfg(windows)]
fn install_now(app: &AppHandle, choice: &Choice) -> Result<(), String> {
    if PAYLOAD.is_empty() {
        return Err("no-payload".to_string());
    }
    let folder = PathBuf::from(choice.path.trim());
    if !folder.is_absolute() {
        return Err("not-writable".to_string());
    }
    check_writable(&folder)?;
    let _ = app.emit(PROGRESS_EVENT, Progress { step: "copy", percent: 4 });
    let temp = std::env::temp_dir().join(format!("shelly-setup-{}", std::process::id()));
    std::fs::create_dir_all(&temp).map_err(|error| error.to_string())?;
    let setup = temp.join(format!("Shelly_{VERSION}_setup.exe"));
    std::fs::write(&setup, PAYLOAD).map_err(|error| error.to_string())?;
    let is_update = installed().map(|(location, _)| same_folder(&location, &folder)).unwrap_or(false);
    let result = run_setup(app, &setup, &folder, is_update);
    let _ = std::fs::remove_dir_all(&temp);
    result?;
    let binary = installed().map(|(_, binary)| binary).unwrap_or_else(|| DEFAULT_BINARY.to_string());
    let exe = folder.join(binary);
    let _ = app.emit(PROGRESS_EVENT, Progress { step: "shortcuts", percent: 88 });
    if !choice.is_shortcut && !is_update {
        if let Ok(desktop) = app.path().desktop_dir() {
            let _ = std::fs::remove_file(desktop.join(format!("{PRODUCT}.lnk")));
        }
    }
    save_language(app, &choice.language)?;
    let _ = app.emit(PROGRESS_EVENT, Progress { step: "autostart", percent: 94 });
    set_autostart(&exe, choice.is_autostart)?;
    let _ = app.emit(PROGRESS_EVENT, Progress { step: "done", percent: 100 });
    Ok(())
}

#[cfg(not(windows))]
fn install_now(_app: &AppHandle, _choice: &Choice) -> Result<(), String> {
    Err("unsupported".to_string())
}

#[tauri::command]
pub async fn setup_install(app: AppHandle, choice: Choice) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || install_now(&app, &choice)).await.map_err(|error| error.to_string())?
}

#[tauri::command]
pub fn setup_launch(app: AppHandle) -> Result<(), String> {
    let (location, binary) = installed().ok_or_else(|| "not-installed".to_string())?;
    std::process::Command::new(location.join(binary)).spawn().map_err(|error| error.to_string())?;
    app.exit(0);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_the_language_and_the_folder() {
        assert_eq!(language_of("uk-UA"), "ru");
        assert_eq!(language_of("ru"), "ru");
        assert_eq!(language_of("en-US"), "en");
        assert_eq!(language_of("de-DE"), "en");
        assert_eq!(folder_for(Path::new("D:\\Programs")), PathBuf::from("D:\\Programs\\Shelly"));
        assert_eq!(folder_for(Path::new("D:\\Programs\\shelly")), PathBuf::from("D:\\Programs\\shelly"));
        assert!(same_folder(Path::new("C:\\Users\\Me\\AppData\\Local\\Shelly\\"), Path::new("c:\\users\\me\\appdata\\local\\shelly")));
    }
}