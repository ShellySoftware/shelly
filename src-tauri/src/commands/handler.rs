macro_rules! handler {
    () => {
        tauri::generate_handler![
            crate::application::ui::window::menu::show_window_menu,

            crate::commands::app::app_set_background,
            crate::commands::app::app_open_github,
            crate::commands::app::app_set_language,
            crate::commands::app::app_device_notifications,
            crate::commands::app::app_set_device_notifications,
            crate::commands::autostart::autostart_state,
            crate::commands::autostart::autostart_set,
            crate::commands::taskbar::taskbar_state,
            crate::commands::taskbar::taskbar_set,
            crate::commands::taskbar::taskbar_open_shelly,
            crate::commands::taskbar::taskbar_apps,
            crate::commands::taskbar::taskbar_app_activate,
            crate::commands::taskbar::taskbar_app_launch,
            crate::commands::taskbar::taskbar_app_action,
            crate::commands::taskbar::taskbar_window_action,
            crate::commands::taskbar::taskbar_shelly_action,
            crate::commands::taskbar::taskbar_popup_open,
            crate::commands::taskbar::taskbar_popup_ready,
            crate::commands::taskbar::taskbar_popup_close,
            crate::commands::backup::backup_save,
            crate::commands::backup::backup_restore,
            crate::commands::backup::backup_download,
            crate::commands::files::files_upload,
            crate::commands::files::files_upload_chunk,
            crate::commands::files::files_upload_staged,
            crate::commands::files::files_upload_discard,
            crate::commands::files::files_download,
            crate::commands::files::files_download_many,
            crate::commands::files::files_preview_open,
            crate::commands::files::files_preview_close,
            crate::commands::editor::editor_open,
            crate::commands::dialog::dialog_pick_files,
            crate::commands::dialog::dialog_pick_image,
            crate::commands::dialog::dialog_save_text,

            crate::commands::server::server_address,
            crate::commands::server::server_connect,
            crate::commands::server::server_list,
            crate::commands::server::server_switch,
            crate::commands::server::server_remove,
            crate::commands::server::server_find,
            crate::commands::install::install_server,
            crate::commands::server::server_locate,

            crate::commands::session::session_is_signed_in,
            crate::commands::session::session_sign_out,
            crate::commands::owner::owner_sign_in,
            crate::commands::owner::owner_setup_finish,

            crate::commands::api::api_request,
            crate::commands::pages::project_page_open,
            crate::commands::pages::project_page_close,
            crate::commands::pages::project_open_in_browser,
            crate::commands::pages::site_open,
            crate::commands::pages::help_open,
            crate::commands::realtime::realtime_is_connected,
            crate::commands::updates::app_updates_check,
            crate::commands::updates::app_update_install
        ]
    };
}

pub(crate) use handler;