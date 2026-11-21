pub fn device_name() -> String {
    let host = gethostname::gethostname().to_string_lossy().chars().filter(|char| !char.is_control()).collect::<String>();
    let host = host.trim();
    let name = if host.is_empty() { "Shelly".to_string() } else { format!("Shelly · {host}") };
    name.chars().take(64).collect::<String>().trim().to_string()
}