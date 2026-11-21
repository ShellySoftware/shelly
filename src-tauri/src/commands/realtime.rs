use tauri::State;

use crate::backend::realtime::Realtime;

#[tauri::command]
pub fn realtime_is_connected(realtime: State<'_, Realtime>) -> bool {
    realtime.is_connected()
}