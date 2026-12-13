use tauri::AppHandle;

use crate::application::media::{self, NowPlaying, ShellyMedia};

#[tauri::command]
pub fn media_now() -> Option<NowPlaying> {
    media::now()
}

#[tauri::command]
pub async fn media_control(app: AppHandle, action: String) {
    media::control(&app, &action);
}

#[tauri::command]
pub fn media_shelly(app: AppHandle, owner: String, project: String, media: Option<ShellyMedia>) {
    if owner.len() > 80 || !crate::backend::pages::is_project_id(&project) {
        return;
    }
    let media = media.map(|value| ShellyMedia {
        title: value.title.chars().take(200).collect(),
        subtitle: value.subtitle.map(|text| text.chars().take(200).collect()),
        cover: value.cover.filter(|cover| cover.len() <= 2048 && (cover.starts_with("http://") || cover.starts_with("https://") || cover.starts_with("shelly-app://"))),
        ..value
    });
    media::set_shelly(&app, owner, project, media);
}