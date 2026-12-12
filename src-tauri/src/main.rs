#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    if shelly_lib::run_taskbar_guard() {
        return;
    }
    shelly_lib::run();
}