use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

const FILE_NAME: &str = "settings.json";

#[derive(Serialize, Deserialize, Default, Clone)]
pub struct Settings {
    pub server: Option<String>,
    pub language: Option<String>,
    pub device_notifications: Option<bool>
}

fn path(data_dir: &Path) -> PathBuf {
    data_dir.join(FILE_NAME)
}

pub fn load(data_dir: &Path) -> Settings {
    fs::read_to_string(path(data_dir)).ok().and_then(|text| serde_json::from_str(&text).ok()).unwrap_or_default()
}

pub fn save(data_dir: &Path, settings: &Settings) -> Result<(), String> {
    fs::create_dir_all(data_dir).map_err(|error| error.to_string())?;
    let text = serde_json::to_string_pretty(settings).map_err(|error| error.to_string())?;
    let temporary = data_dir.join(format!("{FILE_NAME}.tmp"));
    fs::write(&temporary, text).map_err(|error| error.to_string())?;
    fs::rename(&temporary, path(data_dir)).map_err(|error| error.to_string())
}