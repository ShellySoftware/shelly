mod application;
mod backend;
mod commands;

use application::ui::window::{browser_defaults, menu, placement, restore};
use tauri::{Manager, WindowEvent};

pub const MAIN_WINDOW: &str = "main";
const MAIN_WINDOW_MIN_SIZE: (f64, f64) = (1000.0, 640.0);
const MAIN_WINDOW_SCREEN_SHARE: f64 = 0.8;

fn fit_main_window_to_monitor(window: &tauri::WebviewWindow) {
    let Some(area) = placement::primary_work_area(window) else { return };
    let width = (area.width * MAIN_WINDOW_SCREEN_SHARE).max(MAIN_WINDOW_MIN_SIZE.0).round();
    let height = (area.height * MAIN_WINDOW_SCREEN_SHARE).max(MAIN_WINDOW_MIN_SIZE.1).round();
    placement::place_centered(window, &area, width, height);
}

fn is_app_url(url: &tauri::Url) -> bool {
    let host = url.host_str().unwrap_or_default();
    match url.scheme() {
        "tauri" => host == "localhost",
        scheme if scheme == backend::pages::SCHEME || scheme == backend::previews::SCHEME => host == "localhost",
        "http" | "https" => {
            host == "tauri.localhost"
                || host == format!("{}.localhost", backend::pages::SCHEME)
                || host == format!("{}.localhost", backend::previews::SCHEME)
                || (cfg!(debug_assertions) && host == "localhost" && url.port() == Some(5180))
        }
        "about" => url.as_str() == "about:blank",
        _ => false
    }
}

fn navigation_guard<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::new("navigation-guard").on_navigation(|_, url| is_app_url(url)).build()
}

fn run_project(mut context: tauri::Context<tauri::Wry>, project: String) {
    if !application::ui::project_window::claim_instance(&project) {
        return;
    }
    context.config_mut().app.windows.clear();
    tauri::Builder::default()
        .plugin(navigation_guard())
        .plugin(tauri_plugin_dialog::init())
        .setup(move |app| {
            application::session::become_guest();
            application::ui::project_window::claim_process(&application::ui::project_window::app_id(&project));
            let data_dir = app.path().app_data_dir()?;
            app.manage(application::session::AppState::open(data_dir));
            app.manage(backend::realtime::Realtime::default());
            app.manage(application::notifier::Notifier::default());
            app.manage(backend::pages::Pages::default());
            app.manage(backend::previews::Previews::default());
            if !application::bridge::is_main_running() {
                if let Ok(exe) = std::env::current_exe() {
                    let _ = std::process::Command::new(exe).arg(application::autostart::LAUNCH_ARG).spawn();
                }
            }
            application::bridge::listen(app.handle(), &project);
            application::ui::project_window::build(app.handle(), &project)?;
            Ok(())
        })
        .register_asynchronous_uri_scheme_protocol(backend::pages::SCHEME, |context, request, responder| {
            let app = context.app_handle().clone();
            tauri::async_runtime::spawn(async move {
                responder.respond(backend::pages::handle(app, request).await);
            });
        })
        .register_asynchronous_uri_scheme_protocol(backend::previews::SCHEME, |context, request, responder| {
            let app = context.app_handle().clone();
            tauri::async_runtime::spawn(async move {
                responder.respond(backend::previews::handle(app, request).await);
            });
        })
        .invoke_handler(commands::handler::handler!())
        .run(context)
        .expect("error while running a Shelly project window");
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    application::ui::platform::display_backend::prefer_wayland();
    let context = tauri::generate_context!();
    if let Some(project) = application::ui::project_window::project_of_args(&std::env::args().collect::<Vec<_>>()) {
        return run_project(context, project);
    }
    tauri::Builder::default()
        .plugin(navigation_guard())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(application::autostart::plugin())
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            if !args.iter().any(|arg| arg == application::autostart::LAUNCH_ARG) {
                application::ui::tray::show_main_window(app);
            }
        }))
        .setup(|app| {
            application::ui::project_window::claim_process(&app.config().identifier);
            let data_dir = app.path().app_data_dir()?;
            app.manage(application::session::AppState::open(data_dir));
            app.manage(backend::realtime::Realtime::default());
            app.manage(application::notifier::Notifier::default());
            app.manage(backend::pages::Pages::default());
            app.manage(backend::previews::Previews::default());
            app.manage(restore::MainWindowRestore::default());
            application::ui::tray::create_tray(app.handle())?;
            application::session::start_realtime(app.handle());
            if let Some(window) = app.get_webview_window(MAIN_WINDOW) {
                let event_window = window.clone();
                window.on_window_event(move |event| match event {
                    WindowEvent::CloseRequested { api, .. } => {
                        api.prevent_close();
                        let _ = event_window.hide();
                    }
                    WindowEvent::Resized(_) => restore::track(&event_window),
                    _ => {}
                });
                menu::track(&window);
                browser_defaults::lock(&window);
                fit_main_window_to_monitor(&window);
                restore::track(&window);
                if !application::autostart::is_launched_by_system() {
                    let _ = window.show();
                }
            }
            application::autostart::setup(app.handle());
            application::ui::island::setup(app.handle());
            application::ui::widgets::setup(app.handle());
            application::media::setup(app.handle());
            backend::local::setup(app.handle());
            application::agents::setup(app.handle());
            application::gpu_helper::setup(app.handle());
            Ok(())
        })
        .register_asynchronous_uri_scheme_protocol(backend::pages::SCHEME, |context, request, responder| {
            let app = context.app_handle().clone();
            tauri::async_runtime::spawn(async move {
                responder.respond(backend::pages::handle(app, request).await);
            });
        })
        .register_asynchronous_uri_scheme_protocol(backend::previews::SCHEME, |context, request, responder| {
            let app = context.app_handle().clone();
            tauri::async_runtime::spawn(async move {
                responder.respond(backend::previews::handle(app, request).await);
            });
        })
        .invoke_handler(commands::handler::handler!())
        .run(context)
        .expect("error while running Shelly");
}