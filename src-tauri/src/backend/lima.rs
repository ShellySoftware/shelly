use std::collections::VecDeque;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::OnceLock;

use serde_json::json;
use sha2::{Digest, Sha256};

use crate::backend::api::ApiError;
use crate::backend::installer;
use crate::backend::local::{read_lines, text, LocalState, LOG_LINES};

const VERSION: &str = "2.3.1";
const ARCHIVES: [(&str, &str, &str); 2] = [
    ("aarch64", "arm64", "79d2b6c357cfd1c4a93ead440d7f545c5b5e159d1c2090c4a2b418cfa4198bc1"),
    ("x86_64", "x86_64", "56a2c9f6a78267d333ebd48da3e254898dc5dce81eb16757e8908404de909baf")
];
const INSTANCE: &str = "shelly-core";
const DEFAULT_MEMORY_GB: u32 = 4;
const MIN_MACOS: u32 = 13;
const UPLOAD: &str = r#"rm -rf /root/.shelly-install && mkdir -p /root/.shelly-install && tar -xzf - -C /root/.shelly-install && sed -i 's/\r$//' /root/.shelly-install/scripts/*.sh"#;

static ROOT: OnceLock<PathBuf> = OnceLock::new();

pub fn init(root: PathBuf) {
    let _ = ROOT.set(root);
}

fn root() -> Option<&'static PathBuf> {
    ROOT.get()
}

fn limactl_path(root: &Path) -> PathBuf {
    root.join("lima").join("bin").join("limactl")
}

fn limactl() -> Option<Command> {
    let root = root()?;
    let path = limactl_path(root);
    if !path.is_file() {
        return None;
    }
    let mut command = Command::new(path);
    command.env("LIMA_HOME", root.join("lima-home")).stdin(Stdio::null());
    Some(command)
}

fn failed(log: Vec<String>) -> ApiError {
    installer::error("install-failed", json!({ "log": log }))
}

pub fn config(memory_gb: u32, image: Option<&Path>) -> String {
    let images = match image {
        Some(path) => format!("images:\n- location: \"{}\"\n  arch: {}", path.display().to_string().replace('"', "\\\""), std::env::consts::ARCH),
        None => [
            "images:",
            "- location: https://cloud.debian.org/images/cloud/bookworm/latest/debian-12-genericcloud-arm64.qcow2",
            "  arch: aarch64",
            "- location: https://cloud.debian.org/images/cloud/bookworm/latest/debian-12-genericcloud-amd64.qcow2",
            "  arch: x86_64"
        ].join("\n")
    };
    [
        "vmType: vz",
        "cpus: 2",
        &format!("memory: {memory_gb}GiB"),
        "disk: 60GiB",
        &images,
        "mounts: []",
        "containerd:",
        "  system: false",
        "  user: false",
        "ssh:",
        "  loadDotSSHPubKeys: false",
        ""
    ].join("\n")
}

pub fn with_memory(config: &str, memory_gb: u32) -> String {
    let mut is_set = false;
    let mut lines: Vec<String> = config
        .lines()
        .map(|line| {
            if line.starts_with("memory:") {
                is_set = true;
                format!("memory: {memory_gb}GiB")
            } else {
                line.to_string()
            }
        })
        .collect();
    if !is_set {
        lines.push(format!("memory: {memory_gb}GiB"));
    }
    let mut result = lines.join("\n");
    result.push('\n');
    result
}

pub fn memory_in(config: &str) -> Option<u32> {
    let value = config.lines().find_map(|line| line.strip_prefix("memory:"))?.trim().trim_matches('"').to_string();
    let number: f64 = value.trim_end_matches(char::is_alphabetic).trim().parse().ok()?;
    let gb = if value.ends_with("MiB") || value.ends_with("MB") { number / 1024.0 } else { number };
    Some(gb.round() as u32)
}

pub fn status_in(list: &str) -> Option<String> {
    list.lines()
        .filter_map(|line| serde_json::from_str::<serde_json::Value>(line).ok())
        .find(|item| item.get("name").and_then(|name| name.as_str()) == Some(INSTANCE))
        .and_then(|item| item.get("status").and_then(|status| status.as_str()).map(str::to_string))
}

pub fn macos_major(version: &str) -> Option<u32> {
    version.trim().split('.').next()?.parse().ok()
}

fn status() -> Option<String> {
    let output = limactl()?.args(["list", "--json"]).output().ok()?;
    status_in(&text(&output.stdout))
}

fn is_new_enough() -> bool {
    Command::new("sw_vers")
        .arg("-productVersion")
        .output()
        .ok()
        .and_then(|output| macos_major(&text(&output.stdout)))
        .is_some_and(|major| major >= MIN_MACOS)
}

pub fn state() -> LocalState {
    let status = status();
    LocalState {
        is_supported: true,
        has_wsl: is_new_enough(),
        is_installed: status.is_some(),
        is_running: status.as_deref() == Some("Running"),
        is_pending: false
    }
}

pub fn enable() -> Result<u32, bool> {
    Err(false)
}

pub fn restart_computer() {}

fn archive_for(arch: &str) -> Option<(&'static str, &'static str)> {
    ARCHIVES.iter().find(|(rust_arch, _, _)| *rust_arch == arch).map(|(_, name, hash)| (*name, *hash))
}

pub fn is_expected(bytes: &[u8], hash: &str) -> bool {
    let digest = Sha256::digest(bytes);
    digest.iter().map(|byte| format!("{byte:02x}")).collect::<String>() == hash
}

async fn ensure_lima(root: &Path, emit: &(dyn Fn(String) + Sync)) -> Result<(), ApiError> {
    if limactl_path(root).is_file() {
        return Ok(());
    }
    let (name, hash) = archive_for(std::env::consts::ARCH).ok_or_else(|| installer::error("local-unsupported", json!({})))?;
    let url = format!("https://github.com/lima-vm/lima/releases/download/v{VERSION}/lima-{VERSION}-Darwin-{name}.tar.gz");
    emit(format!("Lima {VERSION}"));
    let bytes = crate::backend::updates::download_file(&url).await?;
    if !is_expected(&bytes, hash) {
        return Err(ApiError::new(0, "update-signature"));
    }
    let folder = root.join("lima");
    let file = root.join("lima.tar.gz");
    std::fs::create_dir_all(&folder).map_err(|_| failed(vec!["could not create the Lima folder".to_string()]))?;
    std::fs::write(&file, &bytes).map_err(|_| failed(vec!["could not save Lima".to_string()]))?;
    let output = Command::new("tar").arg("-xzf").arg(&file).arg("-C").arg(&folder).output();
    let _ = std::fs::remove_file(&file);
    match output {
        Ok(output) if output.status.success() && limactl_path(root).is_file() => Ok(()),
        _ => Err(failed(vec!["could not unpack Lima".to_string()]))
    }
}

fn run_logged(mut command: Command, emit: &dyn Fn(String)) -> Result<(), ApiError> {
    let mut child = command.stdout(Stdio::null()).stderr(Stdio::piped()).spawn().map_err(|_| failed(vec!["limactl did not start".to_string()]))?;
    let mut log: VecDeque<String> = VecDeque::new();
    read_lines(child.stderr.take(), |line| {
        emit(line.to_string());
        log.push_back(line.to_string());
        if log.len() > LOG_LINES {
            log.pop_front();
        }
    });
    if child.wait().map(|status| status.success()).unwrap_or(false) { Ok(()) } else { Err(failed(Vec::from(log))) }
}

fn default_memory_gb() -> u32 {
    let total = total_memory_gb();
    if total == 0 { DEFAULT_MEMORY_GB } else { DEFAULT_MEMORY_GB.min(total / 2).max(2) }
}

pub async fn create(root: PathBuf, emit: &(dyn Fn(String) + Sync)) -> Result<(), ApiError> {
    init(root.clone());
    ensure_lima(&root, emit).await?;
    let image = root.join("shelly-linux.qcow2");
    let suffix = if std::env::consts::ARCH == "aarch64" { "macos-arm64.qcow2" } else { "macos-x64.qcow2" };
    let image = match crate::backend::updates::download_linux_image(suffix, &image).await {
        Ok(Some(version)) => {
            emit(format!("Shelly Linux {version}"));
            Some(image)
        }
        Err(error) if error.code == "update-signature" => return Err(error),
        _ => None
    };
    let file = root.join("shelly-core.yaml");
    std::fs::write(&file, config(default_memory_gb(), image.as_deref())).map_err(|_| failed(vec!["could not write the VM settings".to_string()]))?;
    let mut create = limactl().ok_or_else(|| failed(vec!["limactl is missing".to_string()]))?;
    create.args(["create", "--tty=false", "--name", INSTANCE]).arg(&file);
    run_logged(create, emit)?;
    let mut start = limactl().ok_or_else(|| failed(vec!["limactl is missing".to_string()]))?;
    start.args(["start", "--tty=false", INSTANCE]);
    let started = run_logged(start, emit);
    if started.is_ok() {
        if let Some(image) = &image {
            let _ = std::fs::remove_file(image);
        }
    }
    started
}

pub fn configure() -> Result<(), ApiError> {
    Ok(())
}

pub fn keep_alive() {
    if status().as_deref() == Some("Running") {
        return;
    }
    if let Some(mut command) = limactl() {
        let _ = command.args(["start", "--tty=false", INSTANCE]).stdout(Stdio::null()).stderr(Stdio::null()).status();
    }
}

fn as_root(script: &str) -> Option<Command> {
    let mut command = limactl()?;
    command.args(["shell", "--workdir", "/", INSTANCE, "sudo", "sh", "-c", script]);
    Some(command)
}

pub fn upload(archive: &[u8]) -> Result<(), ApiError> {
    let mut command = as_root(UPLOAD).ok_or_else(|| failed(vec!["limactl is missing".to_string()]))?;
    let mut child = command.stdin(Stdio::piped()).stdout(Stdio::null()).stderr(Stdio::piped()).spawn().map_err(|_| failed(vec!["limactl did not start".to_string()]))?;
    if let Some(mut stdin) = child.stdin.take() {
        let _ = stdin.write_all(archive);
    }
    let output = child.wait_with_output().map_err(|_| failed(vec![]))?;
    if output.status.success() {
        return Ok(());
    }
    Err(failed(text(&output.stderr).lines().map(str::to_string).collect()))
}

pub fn run_installer(port: u16, mut on_line: impl FnMut(&str)) -> Result<(Vec<String>, bool), ApiError> {
    let script = format!("bash /root/.shelly-install/scripts/install.sh --machine --no-zfs --port={port} 2>&1");
    let mut command = as_root(&script).ok_or_else(|| failed(vec!["limactl is missing".to_string()]))?;
    let mut child = command.stdout(Stdio::piped()).stderr(Stdio::null()).spawn().map_err(|_| failed(vec!["limactl did not start".to_string()]))?;
    let mut log: VecDeque<String> = VecDeque::new();
    read_lines(child.stdout.take(), |line| {
        on_line(line);
        log.push_back(line.to_string());
        if log.len() > LOG_LINES {
            log.pop_front();
        }
    });
    let status = child.wait().map(|status| status.success()).unwrap_or(false);
    Ok((Vec::from(log), status))
}

pub fn stop() {
    if let Some(mut command) = limactl() {
        let _ = command.args(["stop", INSTANCE]).output();
    }
}

pub fn remove() -> bool {
    let Some(mut command) = limactl() else { return false };
    command.args(["delete", "--force", INSTANCE]).output().map(|output| output.status.success()).unwrap_or(false) && status().is_none()
}

fn instance_config() -> Option<PathBuf> {
    Some(root()?.join("lima-home").join(INSTANCE).join("lima.yaml"))
}

pub fn memory_limit() -> Option<u32> {
    memory_in(&std::fs::read_to_string(instance_config()?).ok()?)
}

pub fn set_memory_limit(limit_gb: Option<u32>) -> Result<(), ApiError> {
    let path = instance_config().ok_or_else(|| failed(vec!["no VM settings".to_string()]))?;
    let current = std::fs::read_to_string(&path).map_err(|_| failed(vec!["no VM settings".to_string()]))?;
    stop();
    std::fs::write(&path, with_memory(&current, limit_gb.unwrap_or_else(default_memory_gb))).map_err(|_| failed(vec!["could not write the VM settings".to_string()]))
}

pub fn total_memory_gb() -> u32 {
    Command::new("sysctl")
        .args(["-n", "hw.memsize"])
        .output()
        .ok()
        .and_then(|output| text(&output.stdout).trim().parse::<u64>().ok())
        .map(|bytes| (bytes as f64 / 1024.0 / 1024.0 / 1024.0).round() as u32)
        .unwrap_or(0)
}

pub fn restart_all() {
    stop();
    keep_alive();
}

pub fn dev_archive() -> Option<Vec<u8>> {
    if !cfg!(debug_assertions) {
        return None;
    }
    let source = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../backend");
    if !source.join("scripts/install.sh").is_file() {
        return None;
    }
    let output = Command::new("tar")
        .args(["-czf", "-", "--exclude", "./node_modules", "--exclude", "./data", "--exclude", "./dist", "--exclude", "./.git", "--exclude", "./.env", "-C"])
        .arg(&source)
        .arg(".")
        .output()
        .ok()?;
    output.status.success().then_some(output.stdout)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_a_vz_debian_vm_without_mounts() {
        let config = config(4, None);
        assert!(config.contains("vmType: vz\n"));
        assert!(config.contains("memory: 4GiB\n"));
        assert!(config.contains("mounts: []\n"));
        assert!(config.contains("debian-12-genericcloud-arm64.qcow2"));
        assert_eq!(memory_in(&config), Some(4));
    }

    #[test]
    fn uses_the_downloaded_shelly_linux_image() {
        let config = config(2, Some(Path::new("/Users/me/Library/Application Support/app.shelly.desktop/vm/shelly-linux.qcow2")));
        assert!(config.contains("images:\n- location: \"/Users/me/Library/Application Support/app.shelly.desktop/vm/shelly-linux.qcow2\"\n  arch: "));
        assert!(!config.contains("cloud.debian.org"));
    }

    #[test]
    fn changes_only_the_memory_line() {
        let changed = with_memory("vmType: vz\nmemory: 4GiB\ncpus: 2\n", 8);
        assert_eq!(changed, "vmType: vz\nmemory: 8GiB\ncpus: 2\n");
        assert_eq!(memory_in("memory: \"6144MiB\"\n"), Some(6));
        assert_eq!(memory_in("cpus: 2\n"), None);
    }

    #[test]
    fn reads_the_instance_status_and_macos_version() {
        let list = "{\"name\":\"default\",\"status\":\"Running\"}\n{\"name\":\"shelly-core\",\"status\":\"Stopped\",\"cpus\":2}\n";
        assert_eq!(status_in(list).as_deref(), Some("Stopped"));
        assert_eq!(status_in("{\"name\":\"default\",\"status\":\"Running\"}\n"), None);
        assert_eq!(macos_major("14.6.1\n"), Some(14));
        assert_eq!(macos_major("12.7"), Some(12));
    }

    #[test]
    fn knows_both_mac_archives_and_checks_the_hash() {
        assert_eq!(archive_for("aarch64").map(|(name, _)| name), Some("arm64"));
        assert_eq!(archive_for("x86_64").map(|(name, _)| name), Some("x86_64"));
        assert!(is_expected(b"abc", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"));
        assert!(!is_expected(b"abd", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"));
    }
}