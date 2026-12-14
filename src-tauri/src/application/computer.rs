use std::collections::HashSet;
use std::sync::{Mutex, OnceLock};
use std::time::Instant;

use serde::Serialize;
use sysinfo::{CpuRefreshKind, Disks, Networks, System};

use crate::application::media;

pub const PARTS: [&str; 7] = ["system", "cpu", "memory", "disks", "network", "battery", "media"];

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemInfo {
    name: Option<String>,
    os: Option<String>,
    uptime: Option<u64>
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CpuInfo {
    usage: f32,
    cores: Vec<f32>,
    frequency: u64,
    brand: String
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MemoryInfo {
    total: u64,
    used: u64,
    swap_total: u64,
    swap_used: u64
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiskInfo {
    name: String,
    mount: String,
    total: u64,
    free: u64,
    is_removable: bool
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NetworkInfo {
    received: u64,
    sent: u64
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BatteryInfo {
    level: f32,
    is_charging: bool,
    seconds_left: Option<u64>
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VolumeInfo {
    level: f32,
    is_muted: bool
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaInfo {
    playing: Option<media::NowPlaying>,
    volume: Option<VolumeInfo>
}

#[derive(Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Computer {
    #[serde(skip_serializing_if = "Option::is_none")]
    system: Option<SystemInfo>,
    #[serde(skip_serializing_if = "Option::is_none")]
    cpu: Option<CpuInfo>,
    #[serde(skip_serializing_if = "Option::is_none")]
    memory: Option<MemoryInfo>,
    #[serde(skip_serializing_if = "Option::is_none")]
    disks: Option<Vec<DiskInfo>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    network: Option<NetworkInfo>,
    #[serde(skip_serializing_if = "Option::is_none")]
    battery: Option<Option<BatteryInfo>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    media: Option<MediaInfo>
}

struct Probe {
    system: Option<System>,
    disks: Option<Disks>,
    networks: Option<Networks>,
    networks_at: Instant,
    times: Vec<(u64, u64)>
}

fn probe() -> &'static Mutex<Probe> {
    static PROBE: OnceLock<Mutex<Probe>> = OnceLock::new();
    PROBE.get_or_init(|| Mutex::new(Probe { system: None, disks: None, networks: None, networks_at: Instant::now(), times: Vec::new() }))
}

fn is_loopback(name: &str) -> bool {
    let name = name.to_lowercase();
    name == "lo" || name.starts_with("lo0") || name.contains("loopback")
}

fn system_of(probe: &mut Probe) -> Option<&mut System> {
    if probe.system.is_none() {
        let mut system = System::new();
        system.refresh_cpu_specifics(CpuRefreshKind::everything());
        probe.system = Some(system);
    }
    probe.system.as_mut()
}

fn usage_between(before: &[(u64, u64)], after: &[(u64, u64)]) -> Option<Vec<f32>> {
    if before.len() != after.len() || after.is_empty() {
        return None;
    }
    Some(before.iter().zip(after).map(|((idle, total), (next_idle, next_total))| {
        let spent = next_total.saturating_sub(*total);
        if spent == 0 {
            return 0.0;
        }
        let busy = spent.saturating_sub(next_idle.saturating_sub(*idle));
        (busy as f64 / spent as f64 * 100.0).clamp(0.0, 100.0) as f32
    }).collect())
}

fn cpu(probe: &mut Probe) -> Option<CpuInfo> {
    let times = cpu_times::read();
    let measured = times.as_ref().and_then(|times| usage_between(&probe.times, times));
    if let Some(times) = times {
        probe.times = times;
    }
    let system = system_of(probe)?;
    system.refresh_cpu_specifics(CpuRefreshKind::nothing().with_cpu_usage().with_frequency());
    let cpus = system.cpus();
    let cores = measured.unwrap_or_else(|| cpus.iter().map(|core| core.cpu_usage().clamp(0.0, 100.0)).collect());
    let usage = if cores.is_empty() { system.global_cpu_usage().clamp(0.0, 100.0) } else { cores.iter().sum::<f32>() / cores.len() as f32 };
    Some(CpuInfo {
        usage,
        cores,
        frequency: cpus.iter().map(|core| core.frequency()).max().unwrap_or(0),
        brand: cpus.first().map(|core| core.brand().trim().to_string()).unwrap_or_default()
    })
}

fn memory(probe: &mut Probe) -> Option<MemoryInfo> {
    let system = system_of(probe)?;
    system.refresh_memory();
    Some(MemoryInfo { total: system.total_memory(), used: system.used_memory(), swap_total: system.total_swap(), swap_used: system.used_swap() })
}

fn disks(probe: &mut Probe) -> Option<Vec<DiskInfo>> {
    if probe.disks.is_none() {
        probe.disks = Some(Disks::new());
    }
    let disks = probe.disks.as_mut()?;
    disks.refresh(true);
    let mut seen = HashSet::new();
    Some(disks.iter()
        .filter(|disk| disk.total_space() > 0)
        .filter(|disk| seen.insert(disk.mount_point().to_path_buf()))
        .map(|disk| DiskInfo {
            name: disk.name().to_string_lossy().trim().to_string(),
            mount: disk.mount_point().to_string_lossy().to_string(),
            total: disk.total_space(),
            free: disk.available_space(),
            is_removable: disk.is_removable()
        })
        .collect())
}

fn network(probe: &mut Probe) -> Option<NetworkInfo> {
    if probe.networks.is_none() {
        let mut networks = Networks::new();
        networks.refresh(true);
        probe.networks = Some(networks);
        probe.networks_at = Instant::now();
    }
    let networks = probe.networks.as_mut()?;
    networks.refresh(true);
    let seconds = probe.networks_at.elapsed().as_secs_f64().max(0.001);
    probe.networks_at = Instant::now();
    let (received, sent) = networks.iter()
        .filter(|(name, _)| !is_loopback(name))
        .fold((0u64, 0u64), |(received, sent), (_, data)| (received + data.received(), sent + data.transmitted()));
    Some(NetworkInfo { received: (received as f64 / seconds) as u64, sent: (sent as f64 / seconds) as u64 })
}

fn battery() -> Option<BatteryInfo> {
    use starship_battery::units::ratio::percent;
    use starship_battery::units::time::second;
    use starship_battery::State;

    let manager = starship_battery::Manager::new().ok()?;
    let battery = manager.batteries().ok()?.flatten().next()?;
    let is_charging = matches!(battery.state(), State::Charging | State::Full);
    let left = if is_charging { battery.time_to_full() } else { battery.time_to_empty() };
    Some(BatteryInfo {
        level: battery.state_of_charge().get::<percent>().clamp(0.0, 100.0),
        is_charging,
        seconds_left: left.map(|time| time.get::<second>().max(0.0) as u64)
    })
}

fn system_info() -> SystemInfo {
    SystemInfo { name: System::host_name(), os: System::long_os_version(), uptime: Some(System::uptime()) }
}

pub fn read(parts: &[String]) -> Computer {
    let wants = |part: &str| parts.iter().any(|item| item == part);
    let mut computer = Computer::default();
    let Ok(mut probe) = probe().lock() else { return computer };
    if wants("system") {
        computer.system = Some(system_info());
    }
    if wants("cpu") {
        computer.cpu = cpu(&mut probe);
    }
    if wants("memory") {
        computer.memory = memory(&mut probe);
    }
    if wants("disks") {
        computer.disks = disks(&mut probe);
    }
    if wants("network") {
        computer.network = network(&mut probe);
    }
    drop(probe);
    if wants("battery") {
        computer.battery = Some(battery());
    }
    if wants("media") {
        computer.media = Some(MediaInfo { playing: media::system_now(), volume: volume::read() });
    }
    computer
}

#[cfg(target_os = "windows")]
mod cpu_times {
    use std::mem::size_of;

    use windows::Wdk::System::SystemInformation::{NtQuerySystemInformation, SystemProcessorPerformanceInformation};
    use windows::Win32::System::WindowsProgramming::SYSTEM_PROCESSOR_PERFORMANCE_INFORMATION;

    const MOST_CORES: usize = 256;

    pub fn read() -> Option<Vec<(u64, u64)>> {
        let mut cores = vec![SYSTEM_PROCESSOR_PERFORMANCE_INFORMATION::default(); MOST_CORES];
        let mut length = 0u32;
        let status = unsafe {
            NtQuerySystemInformation(
                SystemProcessorPerformanceInformation,
                cores.as_mut_ptr().cast(),
                (cores.len() * size_of::<SYSTEM_PROCESSOR_PERFORMANCE_INFORMATION>()) as u32,
                &mut length
            )
        };
        if status.is_err() {
            return None;
        }
        cores.truncate(length as usize / size_of::<SYSTEM_PROCESSOR_PERFORMANCE_INFORMATION>());
        Some(cores.iter().map(|core| (core.IdleTime as u64, (core.KernelTime + core.UserTime) as u64)).collect())
    }
}

#[cfg(not(target_os = "windows"))]
mod cpu_times {
    pub fn read() -> Option<Vec<(u64, u64)>> {
        None
    }
}

#[cfg(target_os = "windows")]
mod volume {
    use windows::Win32::Media::Audio::Endpoints::IAudioEndpointVolume;
    use windows::Win32::Media::Audio::{eConsole, eRender, IMMDeviceEnumerator, MMDeviceEnumerator};
    use windows::Win32::System::Com::{CoCreateInstance, CoInitializeEx, CLSCTX_ALL, COINIT_MULTITHREADED};

    use super::VolumeInfo;

    pub fn read() -> Option<VolumeInfo> {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            let devices: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL).ok()?;
            let device = devices.GetDefaultAudioEndpoint(eRender, eConsole).ok()?;
            let endpoint = device.Activate::<IAudioEndpointVolume>(CLSCTX_ALL, None).ok()?;
            let level = endpoint.GetMasterVolumeLevelScalar().ok()?;
            let is_muted = endpoint.GetMute().ok()?.as_bool();
            Some(VolumeInfo { level: (level * 100.0).clamp(0.0, 100.0), is_muted })
        }
    }
}

#[cfg(not(target_os = "windows"))]
mod volume {
    use super::VolumeInfo;

    pub fn read() -> Option<VolumeInfo> {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_only_the_asked_parts() {
        let computer = read(&["memory".to_string(), "system".to_string()]);
        assert!(computer.memory.is_some());
        assert!(computer.system.is_some());
        assert!(computer.cpu.is_none());
        assert!(computer.media.is_none());
        let json = serde_json::to_value(&computer).unwrap();
        assert!(json.get("cpu").is_none());
        assert!(json["memory"]["total"].as_u64().unwrap() > 0);
    }

    #[test]
    fn counts_busy_time_between_two_readings() {
        assert_eq!(usage_between(&[(100, 200)], &[(150, 300)]), Some(vec![50.0]));
        assert_eq!(usage_between(&[(0, 0)], &[(0, 0)]), Some(vec![0.0]));
        assert_eq!(usage_between(&[], &[(10, 20)]), None);
    }

    #[test]
    fn skips_loopback_interfaces() {
        assert!(is_loopback("Loopback Pseudo-Interface 1"));
        assert!(is_loopback("lo"));
        assert!(!is_loopback("Ethernet"));
    }
}