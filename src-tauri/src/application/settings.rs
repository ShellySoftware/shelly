use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

const FILE_NAME: &str = "settings.json";
pub const SERVER_LIMIT: usize = 10;

#[derive(Serialize, Deserialize, Default, Clone, PartialEq)]
pub struct SavedServer {
    pub key: String,
    pub origin: String,
    #[serde(default)]
    pub id: Option<String>,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub addresses: Vec<String>
}

#[derive(Serialize, Deserialize, Default, Clone)]
pub struct Settings {
    #[serde(default, skip_serializing)]
    server: Option<String>,
    #[serde(default)]
    pub servers: Vec<SavedServer>,
    #[serde(default)]
    pub current: Option<String>,
    pub language: Option<String>,
    pub device_notifications: Option<bool>,
    #[serde(default)]
    pub island: Option<bool>,
    #[serde(default)]
    pub local_server: Option<bool>,
    #[serde(default)]
    pub local_pending: Option<bool>,
    #[serde(default)]
    pub agents_token: Option<String>,
    #[serde(default)]
    pub agent_sounds: Option<bool>,
    #[serde(default)]
    pub widgets: Vec<crate::application::ui::widgets::PlacedWidget>,
    #[serde(default)]
    pub welcomed: Option<bool>,
    #[serde(default)]
    pub gpu_helper_auto: Option<bool>,
    #[serde(default)]
    pub gpu_helper_id: Option<String>
}

impl Settings {
    pub fn current(&self) -> Option<&SavedServer> {
        let key = self.current.as_deref()?;
        self.servers.iter().find(|server| server.key == key)
    }

    pub fn current_mut(&mut self) -> Option<&mut SavedServer> {
        let key = self.current.clone()?;
        self.servers.iter_mut().find(|server| server.key == key)
    }

    pub fn find(&self, key: &str) -> Option<&SavedServer> {
        self.servers.iter().find(|server| server.key == key)
    }

    pub fn find_mut(&mut self, key: &str) -> Option<&mut SavedServer> {
        self.servers.iter_mut().find(|server| server.key == key)
    }

    fn migrate(&mut self) -> bool {
        let Some(origin) = self.server.take() else {
            return false;
        };
        if self.servers.is_empty() {
            let key = new_key();
            self.servers.push(SavedServer { key: key.clone(), origin, ..SavedServer::default() });
            self.current = Some(key);
        }
        true
    }
}

pub fn new_key() -> String {
    let mut bytes = [0u8; 8];
    let _ = getrandom::fill(&mut bytes);
    bytes.iter().map(|byte| format!("{byte:02x}")).collect()
}

fn path(data_dir: &Path) -> PathBuf {
    data_dir.join(FILE_NAME)
}

pub fn load(data_dir: &Path) -> Settings {
    let mut settings: Settings = fs::read_to_string(path(data_dir)).ok().and_then(|text| serde_json::from_str(&text).ok()).unwrap_or_default();
    if settings.migrate() {
        let _ = save(data_dir, &settings);
    }
    settings
}

pub fn save(data_dir: &Path, settings: &Settings) -> Result<(), String> {
    fs::create_dir_all(data_dir).map_err(|error| error.to_string())?;
    let text = serde_json::to_string_pretty(settings).map_err(|error| error.to_string())?;
    let temporary = data_dir.join(format!("{FILE_NAME}.tmp"));
    fs::write(&temporary, text).map_err(|error| error.to_string())?;
    fs::rename(&temporary, path(data_dir)).map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn moves_the_old_single_server_into_the_list() {
        let mut settings: Settings = serde_json::from_str(r#"{ "server": "http://192.168.1.10:3100", "language": "ru" }"#).unwrap();
        assert!(settings.migrate());
        assert_eq!(settings.servers.len(), 1);
        assert_eq!(settings.current().map(|server| server.origin.as_str()), Some("http://192.168.1.10:3100"));
        let text = serde_json::to_string(&settings).unwrap();
        assert!(!text.contains("\"server\""));
        let mut again: Settings = serde_json::from_str(&text).unwrap();
        assert!(!again.migrate());
        assert_eq!(again.servers.len(), 1);
    }
}