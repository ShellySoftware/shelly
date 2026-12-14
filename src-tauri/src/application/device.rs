use std::fs;
use std::path::Path;

const ID_FILE: &str = "device-id";

pub fn device_id(data_dir: &Path) -> Option<String> {
    let path = data_dir.join(ID_FILE);
    if let Ok(text) = fs::read_to_string(&path) {
        let text = text.trim();
        if text.len() == 32 && text.chars().all(|char| char.is_ascii_hexdigit() && !char.is_ascii_uppercase()) {
            return Some(text.to_string());
        }
    }
    let mut bytes = [0u8; 16];
    getrandom::fill(&mut bytes).ok()?;
    let id = bytes.iter().map(|byte| format!("{byte:02x}")).collect::<String>();
    fs::create_dir_all(data_dir).ok()?;
    fs::write(&path, &id).ok()?;
    Some(id)
}

pub fn device_name() -> String {
    let host = gethostname::gethostname().to_string_lossy().chars().filter(|char| !char.is_control()).collect::<String>();
    let host = host.trim();
    let name = if host.is_empty() { "Shelly".to_string() } else { format!("Shelly · {host}") };
    name.chars().take(64).collect::<String>().trim().to_string()
}