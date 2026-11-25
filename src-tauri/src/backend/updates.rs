use reqwest::Url;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::sync::OnceLock;
use std::time::Duration;
use tauri::{AppHandle, Emitter};
use tauri_plugin_updater::UpdaterExt;

use crate::backend::api::ApiError;

pub const PROGRESS_EVENT: &str = "app-update:progress";
const RELEASES_URL: &str = "https://api.github.com/repos/ShellySoftware/shelly-releases/releases?per_page=30";
const RELEASE_PUBLIC_KEY: &str = "";
const MANIFEST: &str = "shelly-release.json";
const APP_FEED: &str = "latest.json";
const REQUEST_TIMEOUT: Duration = Duration::from_secs(15);
const NEWER_LIMIT: usize = 10;

#[derive(Serialize, Deserialize, Clone)]
pub struct Localized {
    pub en: String,
    pub ru: String
}

#[derive(Deserialize, Clone)]
struct ReleasePart {
    critical: bool,
    #[serde(default)]
    requires: Option<String>
}

#[derive(Deserialize, Clone)]
struct Manifest {
    version: String,
    notes: Localized,
    #[serde(default)]
    core: Option<ReleasePart>,
    #[serde(default)]
    app: Option<ReleasePart>
}

#[derive(Deserialize)]
struct Asset {
    name: String,
    browser_download_url: String
}

#[derive(Deserialize)]
struct Release {
    tag_name: String,
    #[serde(default)]
    draft: bool,
    #[serde(default)]
    prerelease: bool,
    #[serde(default)]
    assets: Vec<Asset>
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdate {
    version: String,
    notes: Vec<Localized>,
    is_critical: bool,
    requires_core: Option<String>
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdatesInfo {
    current: String,
    is_configured: bool,
    available: Option<AppUpdate>,
    app_requires_core: Option<String>,
    server_requires_app: Option<String>
}

struct Source {
    url: String,
    public_key: String
}

fn source() -> Source {
    let mut url = RELEASES_URL.to_string();
    let mut public_key = RELEASE_PUBLIC_KEY.to_string();
    if cfg!(debug_assertions) {
        if let Ok(value) = std::env::var("SHELLY_UPDATES_URL") {
            url = value;
        }
        if let Ok(value) = std::env::var("SHELLY_UPDATES_PUBLIC_KEY") {
            public_key = value;
        }
    }
    Source { url, public_key }
}

fn client() -> &'static reqwest::Client {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    CLIENT.get_or_init(|| {
        reqwest::Client::builder()
            .timeout(REQUEST_TIMEOUT)
            .user_agent(concat!("Shelly/", env!("CARGO_PKG_VERSION")))
            .redirect(reqwest::redirect::Policy::limited(5))
            .build()
            .unwrap_or_default()
    })
}

pub fn parts(version: &str) -> Option<[u64; 3]> {
    let trimmed = version.trim().trim_start_matches('v');
    let mut numbers = trimmed.split('.').map(|part| part.parse::<u64>().ok());
    let result = [numbers.next()??, numbers.next()??, numbers.next()??];
    numbers.next().is_none().then_some(result)
}

pub fn is_newer(left: &str, right: &str) -> bool {
    matches!((parts(left), parts(right)), (Some(left), Some(right)) if left > right)
}

fn unavailable() -> ApiError {
    ApiError::new(0, "update-unavailable")
}

async fn fetch<T: for<'de> Deserialize<'de>>(url: &str) -> Result<T, ApiError> {
    let response = client().get(url).header("accept", "application/vnd.github+json, application/octet-stream").send().await.map_err(|_| unavailable())?;
    if !response.status().is_success() {
        return Err(unavailable());
    }
    response.json::<T>().await.map_err(|_| unavailable())
}

async fn releases() -> Result<Vec<Release>, ApiError> {
    let list: Vec<Release> = fetch(&source().url).await?;
    Ok(list.into_iter().filter(|release| !release.draft && !release.prerelease && parts(&release.tag_name).is_some()).collect())
}

async fn manifest_of(release: &Release) -> Option<Manifest> {
    let asset = release.assets.iter().find(|asset| asset.name == MANIFEST)?;
    let manifest: Manifest = fetch(&asset.browser_download_url).await.ok()?;
    (parts(&manifest.version) == parts(&release.tag_name)).then_some(manifest)
}

pub async fn check(server_version: Option<String>) -> Result<UpdatesInfo, ApiError> {
    let current = env!("CARGO_PKG_VERSION").to_string();
    let source = source();
    if source.public_key.is_empty() {
        return Ok(UpdatesInfo { current, is_configured: false, available: None, app_requires_core: None, server_requires_app: None });
    }
    let mut list = releases().await?;
    list.sort_by(|left, right| parts(&right.tag_name).cmp(&parts(&left.tag_name)));
    let wanted: Vec<&Release> = list.iter()
        .filter(|release| is_newer(&release.tag_name, &current))
        .take(NEWER_LIMIT)
        .chain(list.iter().filter(|release| parts(&release.tag_name) == parts(&current)))
        .chain(list.iter().filter(|release| server_version.as_deref().is_some_and(|server| parts(&release.tag_name) == parts(server))))
        .collect();
    let mut manifests: HashMap<[u64; 3], Manifest> = HashMap::new();
    for release in wanted {
        let key = parts(&release.tag_name).unwrap_or_default();
        if manifests.contains_key(&key) {
            continue;
        }
        if let Some(manifest) = manifest_of(release).await {
            manifests.insert(key, manifest);
        }
    }
    let mut newer: Vec<&Manifest> = manifests.values().filter(|manifest| manifest.app.is_some() && is_newer(&manifest.version, &current)).collect();
    newer.sort_by(|left, right| parts(&right.version).cmp(&parts(&left.version)));
    let available = newer.first().map(|newest| AppUpdate {
        version: newest.version.clone(),
        notes: newer.iter().map(|manifest| manifest.notes.clone()).collect(),
        is_critical: newer.iter().any(|manifest| manifest.app.as_ref().is_some_and(|part| part.critical)),
        requires_core: newest.app.as_ref().and_then(|part| part.requires.clone())
    });
    let app_requires_core = parts(&current).and_then(|key| manifests.get(&key)).and_then(|manifest| manifest.app.as_ref()).and_then(|part| part.requires.clone());
    let server_requires_app = server_version.as_deref().and_then(parts).and_then(|key| manifests.get(&key)).and_then(|manifest| manifest.core.as_ref()).and_then(|part| part.requires.clone());
    Ok(UpdatesInfo { current, is_configured: true, available, app_requires_core, server_requires_app })
}

pub async fn install(app: &AppHandle, version: &str) -> Result<(), ApiError> {
    let source = source();
    if source.public_key.is_empty() {
        return Err(ApiError::new(0, "update-unsupported"));
    }
    let list = releases().await?;
    let release = list.iter().find(|release| parts(&release.tag_name).is_some() && parts(&release.tag_name) == parts(version)).ok_or_else(unavailable)?;
    let feed = release.assets.iter().find(|asset| asset.name == APP_FEED).ok_or_else(unavailable)?;
    let endpoint = Url::parse(&feed.browser_download_url).map_err(|_| unavailable())?;
    let updater = app.updater_builder()
        .pubkey(source.public_key)
        .endpoints(vec![endpoint])
        .map_err(|_| unavailable())?
        .timeout(Duration::from_secs(60 * 30))
        .build()
        .map_err(|_| ApiError::new(0, "update-unsupported"))?;
    let update = updater.check().await.map_err(|_| unavailable())?.ok_or_else(unavailable)?;
    if parts(&update.version) != parts(version) {
        return Err(ApiError::new(0, "update-signature"));
    }
    let mut downloaded: u64 = 0;
    let progress_app = app.clone();
    update.download_and_install(
        move |chunk, total| {
            downloaded += chunk as u64;
            let _ = progress_app.emit(PROGRESS_EVENT, serde_json::json!({ "downloaded": downloaded, "total": total }));
        },
        || {}
    ).await.map_err(|error| {
        let text = error.to_string().to_lowercase();
        ApiError::new(0, if text.contains("signature") { "update-signature" } else { "update-failed" })
    })?;
    let _ = app.emit(PROGRESS_EVENT, Value::Null);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[ignore]
    fn checks_the_feed_from_the_environment() {
        let info = tauri::async_runtime::block_on(check(Some("0.0.5".to_string()))).map_err(|error| error.code).unwrap();
        println!("{}", serde_json::to_string(&info).unwrap());
    }

    #[test]
    fn compares_versions() {
        assert!(is_newer("v0.2.0", "0.1.9"));
        assert!(is_newer("1.0.0", "0.99.99"));
        assert!(!is_newer("0.1.0", "0.1.0"));
        assert!(!is_newer("broken", "0.1.0"));
        assert_eq!(parts("v1.2.3"), Some([1, 2, 3]));
        assert_eq!(parts("1.2"), None);
        assert_eq!(parts("1.2.3.4"), None);
    }
}