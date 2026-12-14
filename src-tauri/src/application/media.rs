use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};

pub const FILES_SOURCE: &str = "shelly:files";
const CHANGED_EVENT: &str = "media:changed";
const CONTROL_EVENT: &str = "media:control";
const LEVEL_EVENT: &str = "media:level";
const LEVEL_TICK: Duration = Duration::from_millis(33);
const IDLE_TICK: Duration = Duration::from_millis(300);
const POLL: Duration = Duration::from_millis(500);
const ACTIONS: [&str; 5] = ["play", "pause", "toggle", "next", "previous"];
const PAUSE_SHOWN: Duration = Duration::from_secs(30);

#[derive(Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShellyMedia {
    pub title: String,
    pub subtitle: Option<String>,
    pub cover: Option<String>,
    pub is_playing: bool,
    pub position: Option<f64>,
    pub duration: Option<f64>
}

#[derive(Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NowPlaying {
    pub source: &'static str,
    pub project: Option<String>,
    pub app: Option<String>,
    pub title: String,
    pub subtitle: Option<String>,
    pub cover: Option<String>,
    pub is_playing: bool,
    pub position: Option<f64>,
    pub duration: Option<f64>
}

#[derive(Clone, Serialize)]
struct Control {
    project: String,
    action: String
}

struct ShellyEntry {
    owner: String,
    project: String,
    media: ShellyMedia,
    paused_at: Option<Instant>
}

struct MediaState {
    shelly: Vec<ShellyEntry>,
    system: Option<NowPlaying>,
    system_paused_at: Option<Instant>,
    current: Option<NowPlaying>
}

static STATE: Mutex<MediaState> = Mutex::new(MediaState { shelly: Vec::new(), system: None, system_paused_at: None, current: None });

fn is_recent(paused_at: Option<Instant>) -> bool {
    paused_at.map(|at| at.elapsed() < PAUSE_SHOWN).unwrap_or(true)
}

fn paused_since(was_paused: Option<Instant>, is_same: bool, is_playing: bool) -> Option<Instant> {
    if is_playing {
        return None;
    }
    if !is_same {
        return Some(Instant::now().checked_sub(PAUSE_SHOWN).unwrap_or_else(Instant::now));
    }
    Some(was_paused.unwrap_or_else(Instant::now))
}

fn pick(state: &MediaState) -> Option<NowPlaying> {
    let shelly = state.shelly.iter().rev().find(|entry| entry.media.is_playing).or_else(|| state.shelly.iter().rev().find(|entry| is_recent(entry.paused_at)));
    if let Some(ShellyEntry { project, media, .. }) = shelly {
        return Some(NowPlaying {
            source: "shelly",
            project: Some(project.clone()),
            app: None,
            title: media.title.clone(),
            subtitle: media.subtitle.clone(),
            cover: media.cover.clone(),
            is_playing: media.is_playing,
            position: media.position,
            duration: media.duration
        });
    }
    state.system.clone().filter(|system| system.is_playing || is_recent(state.system_paused_at))
}

fn update(app: &AppHandle, change: impl FnOnce(&mut MediaState)) {
    let Ok(mut state) = STATE.lock() else { return };
    change(&mut state);
    let next = pick(&state);
    if next == state.current {
        return;
    }
    state.current = next.clone();
    drop(state);
    let _ = app.emit(CHANGED_EVENT, next);
}

pub fn now() -> Option<NowPlaying> {
    STATE.lock().ok().and_then(|state| state.current.clone())
}

pub fn system_now() -> Option<NowPlaying> {
    STATE.lock().ok().and_then(|state| state.system.clone().filter(|system| system.is_playing || is_recent(state.system_paused_at)))
}

pub fn set_shelly(app: &AppHandle, owner: String, project: String, media: Option<ShellyMedia>) {
    update(app, |state| {
        let previous = state.shelly.iter().position(|entry| entry.owner == owner).map(|index| state.shelly.remove(index));
        if let Some(media) = media.filter(|media| !media.title.trim().is_empty()) {
            let is_same = previous.as_ref().map(|entry| entry.media.title == media.title).unwrap_or(false);
            let paused_at = paused_since(previous.and_then(|entry| entry.paused_at), is_same, media.is_playing);
            state.shelly.push(ShellyEntry { owner, project, media, paused_at });
        }
    });
}

pub fn control(app: &AppHandle, action: &str) {
    if !ACTIONS.contains(&action) {
        return;
    }
    let Some(current) = now() else { return };
    match (current.source, current.project) {
        ("shelly", Some(project)) => {
            crate::application::bridge::push(&project, serde_json::json!({ "type": "media", "action": action }));
            let _ = app.emit(CONTROL_EVENT, Control { project, action: action.to_string() });
        }
        _ => system::control(action)
    }
}

fn is_playing() -> bool {
    STATE.lock().ok().and_then(|state| state.current.as_ref().map(|current| current.is_playing)).unwrap_or(false)
}

fn watch_level(app: AppHandle) {
    thread::spawn(move || {
        let mut meter = level::Meter::new();
        let mut last = -1.0f32;
        loop {
            if !is_playing() {
                if last != 0.0 {
                    last = 0.0;
                    let _ = app.emit(LEVEL_EVENT, 0.0f32);
                }
                thread::sleep(IDLE_TICK);
                continue;
            }
            let value = (meter.peak() * 1000.0).round() / 1000.0;
            if value != last {
                last = value;
                let _ = app.emit(LEVEL_EVENT, value);
            }
            thread::sleep(LEVEL_TICK);
        }
    });
}

pub fn setup(app: &AppHandle) {
    watch_level(app.clone());
    let app = app.clone();
    thread::spawn(move || loop {
        let next = system::read();
        update(&app, |state| {
            let is_same = match (&state.system, &next) {
                (Some(known), Some(fresh)) => known.title == fresh.title && known.app == fresh.app,
                _ => false
            };
            state.system_paused_at = next.as_ref().and_then(|fresh| paused_since(state.system_paused_at, is_same, fresh.is_playing));
            if state.system != next {
                state.system = next;
            }
        });
        thread::sleep(POLL);
    });
}

#[cfg(target_os = "windows")]
mod system {
    use std::sync::Mutex;

    use base64::engine::general_purpose::STANDARD;
    use base64::Engine;
    use windows::Media::Control::{GlobalSystemMediaTransportControlsSession, GlobalSystemMediaTransportControlsSessionManager, GlobalSystemMediaTransportControlsSessionPlaybackStatus};
    use windows::Storage::Streams::{DataReader, IRandomAccessStreamReference};

    use super::NowPlaying;

    const COVER_LIMIT: u32 = 2 * 1024 * 1024;

    struct Cache {
        key: String,
        cover: Option<String>
    }

    static COVER: Mutex<Option<Cache>> = Mutex::new(None);

    fn is_own(session: &GlobalSystemMediaTransportControlsSession) -> bool {
        let id = session.SourceAppUserModelId().map(|id| id.to_string().to_lowercase()).unwrap_or_default();
        id.contains("shelly") || id.contains("msedgewebview2")
    }

    fn is_playing(session: &GlobalSystemMediaTransportControlsSession) -> bool {
        session.GetPlaybackInfo().and_then(|info| info.PlaybackStatus()).map(|status| status == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing).unwrap_or(false)
    }

    thread_local! {
        static MANAGER: std::cell::RefCell<Option<GlobalSystemMediaTransportControlsSessionManager>> = const { std::cell::RefCell::new(None) };
    }

    fn manager() -> Option<GlobalSystemMediaTransportControlsSessionManager> {
        MANAGER.with(|cell| {
            if let Some(manager) = cell.borrow().as_ref() {
                return Some(manager.clone());
            }
            let manager = GlobalSystemMediaTransportControlsSessionManager::RequestAsync().ok()?.join().ok()?;
            *cell.borrow_mut() = Some(manager.clone());
            Some(manager)
        })
    }

    fn session() -> Option<GlobalSystemMediaTransportControlsSession> {
        let manager = manager()?;
        let current = manager.GetCurrentSession().ok().filter(|session| !is_own(session));
        if current.as_ref().is_some_and(is_playing) {
            return current;
        }
        let sessions = manager.GetSessions().ok()?;
        let playing = (0..sessions.Size().unwrap_or(0)).filter_map(|index| sessions.GetAt(index).ok()).find(|session| !is_own(session) && is_playing(session));
        playing.or(current)
    }

    fn app_name(id: &str) -> String {
        let lower = id.to_lowercase();
        let known = [("spotify", "Spotify"), ("msedge", "Edge"), ("chrome", "Chrome"), ("firefox", "Firefox"), ("308046b0af4a39cb", "Firefox"), ("opera", "Opera"), ("brave", "Brave"), ("zunemusic", "Media Player"), ("telegram", "Telegram"), ("vlc", "VLC"), ("yandex", "Yandex"), ("discord", "Discord")];
        if let Some((_, name)) = known.iter().find(|(key, _)| lower.contains(key)) {
            return name.to_string();
        }
        let base = id.split('!').next().unwrap_or(id).split('_').next().unwrap_or(id).trim_end_matches(".exe").trim_end_matches(".EXE");
        let last = base.rsplit(['.', '\\', '/']).next().unwrap_or(base);
        let mut chars = last.chars();
        chars.next().map(|first| first.to_uppercase().chain(chars).collect()).unwrap_or_default()
    }

    fn cover_of(reference: &IRandomAccessStreamReference) -> Option<String> {
        let stream = reference.OpenReadAsync().ok()?.join().ok()?;
        let size = stream.Size().ok()? as u32;
        if size == 0 || size > COVER_LIMIT {
            return None;
        }
        let reader = DataReader::CreateDataReader(&stream).ok()?;
        reader.LoadAsync(size).ok()?.join().ok()?;
        let mut bytes = vec![0u8; size as usize];
        reader.ReadBytes(&mut bytes).ok()?;
        let kind = stream.ContentType().map(|value| value.to_string()).unwrap_or_default();
        let kind = if kind.starts_with("image/") { kind } else { "image/png".to_string() };
        Some(format!("data:{kind};base64,{}", STANDARD.encode(bytes)))
    }

    fn seconds(ticks: i64) -> Option<f64> {
        (ticks > 0).then_some(ticks as f64 / 10_000_000.0)
    }

    pub fn read() -> Option<NowPlaying> {
        let session = session()?;
        let id = session.SourceAppUserModelId().ok()?.to_string();
        let lower = id.to_lowercase();
        if lower.contains("shelly") || lower.contains("msedgewebview2") {
            return None;
        }
        let status = session.GetPlaybackInfo().ok()?.PlaybackStatus().ok()?;
        let is_playing = status == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing;
        if !is_playing && status != GlobalSystemMediaTransportControlsSessionPlaybackStatus::Paused {
            return None;
        }
        let properties = session.TryGetMediaPropertiesAsync().ok()?.join().ok()?;
        let title = properties.Title().ok()?.to_string();
        if title.trim().is_empty() {
            return None;
        }
        let artist = properties.Artist().ok().map(|value| value.to_string()).filter(|value| !value.trim().is_empty());
        let key = format!("{id}\n{title}\n{}", artist.clone().unwrap_or_default());
        let mut cache = COVER.lock().ok()?;
        let cover = match cache.as_ref().filter(|cached| cached.key == key) {
            Some(cached) => cached.cover.clone(),
            None => {
                let cover = properties.Thumbnail().ok().and_then(|reference| cover_of(&reference));
                *cache = Some(Cache { key, cover: cover.clone() });
                cover
            }
        };
        drop(cache);
        let timeline = session.GetTimelineProperties().ok();
        let position = timeline.as_ref().and_then(|line| line.Position().ok()).and_then(|span| seconds(span.Duration));
        let duration = timeline.as_ref().and_then(|line| line.EndTime().ok()).and_then(|span| seconds(span.Duration));
        Some(NowPlaying { source: "system", project: None, app: Some(app_name(&id)), title, subtitle: artist, cover, is_playing, position, duration })
    }

    pub fn control(action: &str) {
        let Some(session) = session() else { return };
        let result = match action {
            "play" => session.TryPlayAsync(),
            "pause" => session.TryPauseAsync(),
            "next" => session.TrySkipNextAsync(),
            "previous" => session.TrySkipPreviousAsync(),
            _ => session.TryTogglePlayPauseAsync()
        };
        if let Ok(operation) = result {
            let _ = operation.join();
        }
    }
}

#[cfg(target_os = "windows")]
mod level {
    use std::time::{Duration, Instant};

    use windows::Win32::Media::Audio::Endpoints::IAudioMeterInformation;
    use windows::Win32::Media::Audio::{eConsole, eRender, IMMDeviceEnumerator, MMDeviceEnumerator};
    use windows::Win32::System::Com::{CoCreateInstance, CoInitializeEx, CLSCTX_ALL, COINIT_MULTITHREADED};

    const REFRESH: Duration = Duration::from_secs(3);

    pub struct Meter {
        meter: Option<IAudioMeterInformation>,
        at: Instant
    }

    impl Meter {
        pub fn new() -> Self {
            unsafe {
                let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            }
            Self { meter: None, at: Instant::now() - REFRESH }
        }

        fn open() -> Option<IAudioMeterInformation> {
            unsafe {
                let devices: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL).ok()?;
                let device = devices.GetDefaultAudioEndpoint(eRender, eConsole).ok()?;
                device.Activate::<IAudioMeterInformation>(CLSCTX_ALL, None).ok()
            }
        }

        pub fn peak(&mut self) -> f32 {
            if self.meter.is_none() || self.at.elapsed() >= REFRESH {
                self.meter = Self::open();
                self.at = Instant::now();
            }
            let Some(meter) = self.meter.as_ref() else { return 0.0 };
            match unsafe { meter.GetPeakValue() } {
                Ok(value) => value.clamp(0.0, 1.0),
                Err(_) => {
                    self.meter = None;
                    0.0
                }
            }
        }
    }
}

#[cfg(not(target_os = "windows"))]
mod level {
    pub struct Meter;

    impl Meter {
        pub fn new() -> Self {
            Self
        }

        pub fn peak(&mut self) -> f32 {
            0.0
        }
    }
}

#[cfg(not(target_os = "windows"))]
mod system {
    use super::NowPlaying;

    pub fn read() -> Option<NowPlaying> {
        None
    }

    pub fn control(_action: &str) {}
}