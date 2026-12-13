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
const RELEASES_URL: &str = "https://api.github.com/repos/ShellySoftware/shelly/releases?per_page=100";
const RELEASE_PUBLIC_KEY: &str = "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IEQyRjI0QzE5Nzk5RkIxRTkKUldUcHNaOTVHVXp5MGhTdEsyUnFsR3VsaEJ3YkJVc25OWUN4R2Rudk1qV3lzVHdtM0Fhd21JVncK";
const CORE_TAG_PREFIX: &str = "core-v";
const LINUX_TAG_PREFIX: &str = "linux-v";
const LINUX_TIMEOUT: Duration = Duration::from_secs(60 * 30);
const CORE_ARCHIVE_LIMIT: u64 = 300 * 1024 * 1024;
const CORE_TIMEOUT: Duration = Duration::from_secs(60 * 10);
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

#[derive(Deserialize, Clone)]
struct Asset {
    name: String,
    browser_download_url: String
}

#[derive(Deserialize, Clone)]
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

async fn published() -> Result<Vec<Release>, ApiError> {
    let list: Vec<Release> = fetch(&source().url).await?;
    Ok(list.into_iter().filter(|release| !release.draft && !release.prerelease).collect())
}

async fn releases() -> Result<Vec<Release>, ApiError> {
    Ok(published().await?.into_iter().filter(|release| parts(&release.tag_name).is_some()).collect())
}

fn core_version(tag: &str) -> Option<&str> {
    tag.strip_prefix(CORE_TAG_PREFIX).filter(|version| parts(version).is_some())
}

async fn manifest_of(release: &Release, version: &str) -> Option<Manifest> {
    let asset = release.assets.iter().find(|asset| asset.name == MANIFEST)?;
    let manifest: Manifest = fetch(&asset.browser_download_url).await.ok()?;
    (parts(&manifest.version) == parts(version)).then_some(manifest)
}

pub async fn check(server_version: Option<String>) -> Result<UpdatesInfo, ApiError> {
    let current = env!("CARGO_PKG_VERSION").to_string();
    let source = source();
    if source.public_key.is_empty() {
        return Ok(UpdatesInfo { current, is_configured: false, available: None, app_requires_core: None, server_requires_app: None });
    }
    let all = published().await?;
    let mut list: Vec<Release> = all.iter().filter(|release| parts(&release.tag_name).is_some()).cloned().collect();
    list.sort_by(|left, right| parts(&right.tag_name).cmp(&parts(&left.tag_name)));
    let wanted: Vec<&Release> = list.iter()
        .filter(|release| is_newer(&release.tag_name, &current))
        .take(NEWER_LIMIT)
        .chain(list.iter().filter(|release| parts(&release.tag_name) == parts(&current)))
        .collect();
    let mut manifests: HashMap<[u64; 3], Manifest> = HashMap::new();
    for release in wanted {
        let key = parts(&release.tag_name).unwrap_or_default();
        if manifests.contains_key(&key) {
            continue;
        }
        if let Some(manifest) = manifest_of(release, &release.tag_name).await {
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
    let server_release = server_version.as_deref().and_then(|server| all.iter().find(|release| core_version(&release.tag_name).and_then(parts) == parts(server)));
    let server_requires_app = match server_release {
        Some(release) => manifest_of(release, core_version(&release.tag_name).unwrap_or_default()).await.and_then(|manifest| manifest.core).and_then(|part| part.requires),
        None => None
    };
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

pub struct CoreRelease {
    pub version: String,
    pub archive: Vec<u8>
}

fn decoded(value: &str) -> Option<String> {
    use base64::Engine;
    let bytes = base64::engine::general_purpose::STANDARD.decode(value.trim()).ok()?;
    String::from_utf8(bytes).ok()
}

pub fn is_signed(archive: &[u8], signature: &str, public_key: &str) -> bool {
    let key = decoded(public_key).and_then(|text| minisign_verify::PublicKey::decode(&text).ok());
    let signature = decoded(signature).and_then(|text| minisign_verify::Signature::decode(&text).ok());
    match (key, signature) {
        (Some(key), Some(signature)) => key.verify(archive, &signature, false).is_ok(),
        _ => false
    }
}

async fn download(url: &str) -> Result<Vec<u8>, ApiError> {
    let failed = || ApiError::new(0, "core-download");
    let response = client().get(url).timeout(CORE_TIMEOUT).header("accept", "application/octet-stream").send().await.map_err(|_| failed())?;
    if !response.status().is_success() || response.content_length().is_some_and(|length| length > CORE_ARCHIVE_LIMIT) {
        return Err(failed());
    }
    let bytes = response.bytes().await.map_err(|_| failed())?;
    if bytes.len() as u64 > CORE_ARCHIVE_LIMIT {
        return Err(failed());
    }
    Ok(bytes.to_vec())
}

pub async fn latest_core() -> Result<CoreRelease, ApiError> {
    let failed = || ApiError::new(0, "core-download");
    let source = source();
    let current = env!("CARGO_PKG_VERSION");
    let mut cores: Vec<(&str, &Release)> = Vec::new();
    let all = published().await.map_err(|_| failed())?;
    for release in &all {
        if let Some(version) = core_version(&release.tag_name) {
            cores.push((version, release));
        }
    }
    cores.sort_by(|left, right| parts(right.0).cmp(&parts(left.0)));
    for (version, release) in cores {
        let Some(manifest) = manifest_of(release, version).await else { continue };
        let requires = manifest.core.as_ref().and_then(|part| part.requires.clone());
        if requires.as_deref().is_some_and(|needed| is_newer(needed, current)) {
            continue;
        }
        let name = format!("shelly-core-{version}.tar.gz");
        let archive = release.assets.iter().find(|asset| asset.name == name).ok_or_else(failed)?;
        let signature = release.assets.iter().find(|asset| asset.name == format!("{name}.sig")).ok_or_else(failed)?;
        let signature = client().get(&signature.browser_download_url).send().await.map_err(|_| failed())?.text().await.map_err(|_| failed())?;
        let bytes = download(&archive.browser_download_url).await?;
        if !is_signed(&bytes, &signature, &source.public_key) {
            return Err(ApiError::new(0, "update-signature"));
        }
        return Ok(CoreRelease { version: version.to_string(), archive: bytes });
    }
    Err(ApiError::new(0, "no-core-release"))
}

#[cfg(any(target_os = "macos", test))]
pub async fn download_file(url: &str) -> Result<Vec<u8>, ApiError> {
    download(url).await
}

pub async fn download_linux_image(suffix: &str, target: &std::path::Path) -> Result<Option<u32>, ApiError> {
    use std::io::Write;
    let failed = || ApiError::new(0, "core-download");
    let refused = || ApiError::new(0, "update-signature");
    let source = source();
    let all = published().await.map_err(|_| failed())?;
    let newest = all
        .iter()
        .filter_map(|release| release.tag_name.strip_prefix(LINUX_TAG_PREFIX).and_then(|number| number.parse::<u32>().ok()).map(|number| (number, release)))
        .max_by_key(|(number, _)| *number);
    let Some((version, release)) = newest else { return Ok(None) };
    let name = format!("shelly-linux-{version}-{suffix}");
    let archive = release.assets.iter().find(|asset| asset.name == name).ok_or_else(failed)?;
    let signature = release.assets.iter().find(|asset| asset.name == format!("{name}.sig")).ok_or_else(failed)?;
    let signature = client().get(&signature.browser_download_url).send().await.map_err(|_| failed())?.text().await.map_err(|_| failed())?;
    let key = decoded(&source.public_key).and_then(|text| minisign_verify::PublicKey::decode(&text).ok()).ok_or_else(refused)?;
    let signature = decoded(&signature).and_then(|text| minisign_verify::Signature::decode(&text).ok()).ok_or_else(refused)?;
    let mut verifier = key.verify_stream(&signature).map_err(|_| refused())?;
    let mut response = client().get(&archive.browser_download_url).timeout(LINUX_TIMEOUT).header("accept", "application/octet-stream").send().await.map_err(|_| failed())?;
    if !response.status().is_success() {
        return Err(failed());
    }
    let mut file = std::fs::File::create(target).map_err(|_| failed())?;
    while let Some(chunk) = response.chunk().await.map_err(|_| failed())? {
        verifier.update(&chunk);
        file.write_all(&chunk).map_err(|_| failed())?;
    }
    drop(file);
    if verifier.finalize().is_err() {
        let _ = std::fs::remove_file(target);
        return Err(refused());
    }
    Ok(Some(version))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[ignore]
    fn downloads_the_signed_linux_image() {
        let target = std::env::temp_dir().join("shelly-linux-check.tar.gz");
        let version = tauri::async_runtime::block_on(download_linux_image("windows-x64.tar.gz", &target)).map_err(|error| error.code).unwrap().expect("a linux-v release");
        println!("shelly linux {version} · {} bytes", std::fs::metadata(&target).map(|meta| meta.len()).unwrap_or(0));
        let _ = std::fs::remove_file(&target);
    }

    #[test]
    #[ignore]
    fn checks_the_feed_from_the_environment() {
        let info = tauri::async_runtime::block_on(check(Some("0.0.5".to_string()))).map_err(|error| error.code).unwrap();
        println!("{}", serde_json::to_string(&info).unwrap());
    }

    #[test]
    fn checks_core_signatures() {
        let key = "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IDhGRjczM0UzNTc5MDUwODUKUldTRlVKQlg0elAzajlBYTN6OGdMZnhjeElPRklMNDY5V0dQWS80aVFaRDdvclhIV1JGcFZ6UVUK";
        let signature = "dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmcm9tIHRhdXJpIHNlY3JldCBrZXkKUlVTRlVKQlg0elAzangxbHhnMWJjdmMxd0hmcWg4ODRDcUlqOXZSTnNCU3NuVklEOHlkbXV2UGNqc1FBbU5CYk1Ba1l0WithVFdLVWNxb09qdU12UTFUbnVMRkVIVlUyRlFvPQp0cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzk2MTA5OTE1CWZpbGU6c2FtcGxlLnR4dAo0TlVHN0t2ZHZxUDlxL01JQk5iTHJjdWU1ek1zSE5vOWl1WWVmTUNyODllR1Q0MzRnVkI2M0MyVk5BRFd2c2xEN0VCWjB2SWRrS3Y4dVhiMmV0eDFDUT09Cg==";
        assert!(is_signed(b"shelly core", signature, key));
        assert!(!is_signed(b"shelly corE", signature, key));
        assert!(!is_signed(b"shelly core", signature, RELEASE_PUBLIC_KEY));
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
        assert_eq!(core_version("core-v0.4.1"), Some("0.4.1"));
        assert_eq!(core_version("v0.4.1"), None);
        assert_eq!(parts("core-v0.4.1"), None);
    }
}