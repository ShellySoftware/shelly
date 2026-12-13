#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod setup;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            setup::setup_defaults,
            setup::setup_free_space,
            setup::setup_pick_folder,
            setup::setup_install,
            setup::setup_launch
        ])
        .run(tauri::generate_context!())
        .expect("the installer could not start")
}