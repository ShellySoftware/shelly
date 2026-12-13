use std::path::PathBuf;

fn main() {
    println!("cargo:rerun-if-env-changed=SHELLY_SETUP");
    let payload = match std::env::var("SHELLY_SETUP") {
        Ok(path) if !path.is_empty() => {
            println!("cargo:rerun-if-changed={path}");
            PathBuf::from(path)
        }
        _ => {
            let empty = PathBuf::from(std::env::var("OUT_DIR").unwrap()).join("empty-setup.exe");
            std::fs::write(&empty, []).unwrap();
            empty
        }
    };
    println!("cargo:rustc-env=SHELLY_PAYLOAD={}", payload.display());
    let config = std::fs::read_to_string("../../src-tauri/tauri.conf.json").unwrap();
    let version = serde_json::from_str::<serde_json::Value>(&config).unwrap()["version"].as_str().unwrap_or("0.0.0").to_string();
    println!("cargo:rerun-if-changed=../../src-tauri/tauri.conf.json");
    println!("cargo:rustc-env=SHELLY_VERSION={version}");
    tauri_build::build()
}