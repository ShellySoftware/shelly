use std::sync::{Mutex, PoisonError};

use tauri::{Manager, PhysicalPosition, PhysicalSize, WebviewWindow};

const FILL_TOLERANCE_PX: u32 = 2;

#[derive(Default)]
struct RestoreState {
    was_maximized: bool,
    normal_size: Option<PhysicalSize<u32>>
}

#[derive(Default)]
pub struct MainWindowRestore(Mutex<RestoreState>);

pub fn track(window: &WebviewWindow) {
    let Ok(size) = window.outer_size() else { return };
    let is_maximized = window.is_maximized().unwrap_or(false);
    let work_area = window.current_monitor().ok().flatten().map(|monitor| *monitor.work_area());
    let fills_work_area = work_area.is_some_and(|area| {
        size.width + FILL_TOLERANCE_PX >= area.size.width && size.height + FILL_TOLERANCE_PX >= area.size.height
    });

    let restore_to = {
        let state = window.state::<MainWindowRestore>();
        let mut state = state.0.lock().unwrap_or_else(PoisonError::into_inner);
        let just_unmaximized = state.was_maximized && !is_maximized;
        state.was_maximized = is_maximized;

        if !is_maximized && !fills_work_area {
            state.normal_size = Some(size);
            None
        } else if just_unmaximized && fills_work_area {
            state.normal_size
        } else {
            None
        }
    };

    if let (Some(normal), Some(area)) = (restore_to, work_area) {
        let x = area.position.x + (area.size.width.saturating_sub(normal.width) / 2) as i32;
        let y = area.position.y + (area.size.height.saturating_sub(normal.height) / 2) as i32;
        move_resize(window, PhysicalPosition::new(x, y), normal);
    }
}

#[cfg(target_os = "linux")]
fn move_resize(window: &WebviewWindow, position: PhysicalPosition<i32>, size: PhysicalSize<u32>) {
    use gtk::prelude::GtkWindowExt;

    let scale_factor = window.scale_factor().unwrap_or(1.0);
    let Ok(gtk_window) = window.gtk_window() else {
        let _ = window.set_position(position);
        let _ = window.set_size(size);
        return;
    };

    let logical = |value: f64| (value / scale_factor).round() as i32;
    gtk_window.move_(logical(position.x as f64), logical(position.y as f64));
    gtk_window.resize(logical(size.width as f64), logical(size.height as f64));
}

#[cfg(not(target_os = "linux"))]
fn move_resize(window: &WebviewWindow, position: PhysicalPosition<i32>, size: PhysicalSize<u32>) {
    let _ = window.set_position(position);
    let _ = window.set_size(size);
}