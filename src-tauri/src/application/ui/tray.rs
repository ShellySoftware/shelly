use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, Wry};

use crate::application::locale::Language;
use crate::application::session::AppState;
use crate::MAIN_WINDOW;

struct TrayTexts {
    open: &'static str,
    quit: &'static str
}

struct TrayItems {
    open: MenuItem<Wry>,
    quit: MenuItem<Wry>
}

fn tray_texts(language: Language) -> TrayTexts {
    match language {
        Language::English => TrayTexts { open: "Open Shelly", quit: "Quit" },
        Language::Russian => TrayTexts { open: "Открыть Shelly", quit: "Выйти" }
    }
}

fn bring_to_front(window: &tauri::WebviewWindow) {
    let _ = window.show();
    let _ = window.unminimize();
    let _ = window.set_focus();
}

fn quit(app: &AppHandle) {
    for window in app.webview_windows().into_values() {
        let _ = window.destroy();
    }
    app.exit(0);
}

pub fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN_WINDOW) {
        bring_to_front(&window);
    }
}

fn toggle_main_window(app: &AppHandle) {
    let Some(window) = app.get_webview_window(MAIN_WINDOW) else { return };
    let is_visible = window.is_visible().unwrap_or(false);
    let is_minimized = window.is_minimized().unwrap_or(false);
    if is_visible && !is_minimized {
        let _ = window.hide();
    } else {
        bring_to_front(&window);
    }
}

pub fn create_tray(app: &AppHandle) -> tauri::Result<()> {
    let texts = tray_texts(app.state::<AppState>().language());
    let open_item = MenuItem::with_id(app, "open", texts.open, true, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, "quit", texts.quit, true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open_item, &quit_item])?;

    let mut builder = TrayIconBuilder::with_id(crate::application::ui::island::TRAY_ID)
        .tooltip("Shelly")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show_main_window(app),
            "quit" => quit(app),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, rect, .. } = event {
                let app = tray.app_handle();
                if crate::application::ui::island::is_menubar(app) {
                    crate::application::ui::island::toggle_menubar(app, rect);
                } else {
                    toggle_main_window(app);
                }
            }
        });

    if let Some(icon) = app.default_window_icon().cloned() {
        builder = builder.icon(icon);
    }

    builder.build(app)?;
    app.manage(TrayItems { open: open_item, quit: quit_item });
    Ok(())
}

pub fn set_language(app: &AppHandle, language: Language) {
    let Some(items) = app.try_state::<TrayItems>() else { return };
    let texts = tray_texts(language);
    let _ = items.open.set_text(texts.open);
    let _ = items.quit.set_text(texts.quit);
}