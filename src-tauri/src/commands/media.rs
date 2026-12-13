use tauri::AppHandle;

use crate::application::media::{self, NowPlaying, ShellyMedia};

const LINK_LIMIT: usize = 2048;
const PICTURE_LIMIT: usize = 64 * 1024;

fn is_cover(cover: &str) -> bool {
    let is_link = cover.len() <= LINK_LIMIT && (cover.starts_with("http://") || cover.starts_with("https://") || cover.starts_with("shelly-app://"));
    let is_picture = cover.len() <= PICTURE_LIMIT && (cover.starts_with("data:image/jpeg;base64,") || cover.starts_with("data:image/png;base64,"));
    is_link || is_picture
}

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
    if crate::application::session::is_guest() {
        crate::application::bridge::forward_media(&app, &owner, &project, media.as_ref());
        return;
    }
    accept(&app, owner, project, media);
}

pub fn accept(app: &AppHandle, owner: String, project: String, media: Option<ShellyMedia>) {
    if owner.len() > 80 || !(project == media::FILES_SOURCE || crate::backend::pages::is_project_id(&project)) {
        return;
    }
    let media = media.map(|value| ShellyMedia {
        title: value.title.chars().take(200).collect(),
        subtitle: value.subtitle.map(|text| text.chars().take(200).collect()),
        cover: value.cover.filter(|cover| is_cover(cover)),
        ..value
    });
    media::set_shelly(app, owner, project, media);
}