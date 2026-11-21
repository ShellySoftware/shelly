use tauri::{LogicalPosition, LogicalSize, Monitor, WebviewWindow};

pub struct WorkArea {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64
}

fn largest_monitor(window: &WebviewWindow) -> Option<Monitor> {
    window.available_monitors().ok()?.into_iter().max_by(|first, second| logical_area(first).total_cmp(&logical_area(second)))
}

fn logical_area(monitor: &Monitor) -> f64 {
    let size = monitor.size().to_logical::<f64>(monitor.scale_factor());
    size.width * size.height
}

pub fn primary_work_area(window: &WebviewWindow) -> Option<WorkArea> {
    let monitor = window
        .primary_monitor()
        .ok()
        .flatten()
        .or_else(|| window.current_monitor().ok().flatten())
        .or_else(|| largest_monitor(window))?;

    let scale_factor = monitor.scale_factor();
    let work_area = monitor.work_area();
    let size = work_area.size.to_logical::<f64>(scale_factor);
    let position = work_area.position.to_logical::<f64>(scale_factor);
    Some(WorkArea { x: position.x, y: position.y, width: size.width, height: size.height })
}

pub fn place_centered(window: &WebviewWindow, area: &WorkArea, width: f64, height: f64) {
    let x = area.x + ((area.width - width) / 2.0).max(0.0);
    let y = area.y + ((area.height - height) / 2.0).max(0.0);

    let _ = window.set_size(LogicalSize::new(width, height));
    let _ = window.set_position(LogicalPosition::new(x.round(), y.round()));
}