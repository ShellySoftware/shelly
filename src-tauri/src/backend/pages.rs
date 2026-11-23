use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use reqwest::Method;
use std::sync::Mutex;
use tauri::http::{header, Request, Response, StatusCode};
use tauri::{AppHandle, Manager};

use crate::application::session;
use crate::backend::api::{self, ApiError};

pub const SCHEME: &str = "shelly-app";
const PAGE_LIMIT: usize = 16;
const CHUNK_BYTES: u64 = 4 * 1024 * 1024;
const FORWARDED_REQUEST: [header::HeaderName; 4] = [header::CONTENT_TYPE, header::ACCEPT, header::ACCEPT_LANGUAGE, header::RANGE];
const FORWARDED_RESPONSE: [header::HeaderName; 3] = [header::CONTENT_TYPE, header::CONTENT_RANGE, header::ACCEPT_RANGES];

#[derive(Default)]
pub struct Pages(Mutex<Vec<(String, String)>>);

pub fn is_project_id(id: &str) -> bool {
    let bytes = id.as_bytes();
    (2..=32).contains(&bytes.len())
        && bytes[0].is_ascii_lowercase()
        && bytes.iter().all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || *byte == b'-')
}

pub fn open(app: &AppHandle, project: &str) -> Result<String, ApiError> {
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).map_err(|_| ApiError::new(0, "unknown"))?;
    let key = URL_SAFE_NO_PAD.encode(bytes);
    let pages = app.state::<Pages>();
    let mut open = pages.0.lock().map_err(|_| ApiError::new(0, "unknown"))?;
    open.push((key.clone(), project.to_string()));
    let extra = open.len().saturating_sub(PAGE_LIMIT);
    open.drain(..extra);
    Ok(page_url(&key))
}

pub fn close(app: &AppHandle, url: &str) {
    let Some(key) = key_of_url(url) else { return };
    if let Ok(mut open) = app.state::<Pages>().0.lock() {
        open.retain(|(known, _)| known != &key);
    }
}

fn page_url(key: &str) -> String {
    if cfg!(windows) {
        format!("http://{SCHEME}.localhost/{key}/")
    } else {
        format!("{SCHEME}://localhost/{key}/")
    }
}

fn key_of_url(url: &str) -> Option<String> {
    let rest = url.split_once("localhost/")?.1;
    rest.split('/').next().filter(|key| !key.is_empty()).map(str::to_string)
}

fn project_of(app: &AppHandle, key: &str) -> Option<String> {
    let pages = app.state::<Pages>();
    let open = pages.0.lock().ok()?;
    open.iter().find(|(known, _)| known == key).map(|(_, project)| project.clone())
}

fn is_page_path(path: &str) -> bool {
    let lower = path.to_ascii_lowercase();
    !path.contains("..")
        && !path.contains("//")
        && !lower.contains("%2e")
        && !lower.contains("%2f")
        && !lower.contains("%5c")
        && path.chars().all(|char| char.is_ascii_alphanumeric() || "/-_.%".contains(char))
}

fn core_path(project: &str, rest: &str, query: Option<&str>) -> Option<String> {
    if !is_page_path(rest) {
        return None;
    }
    let query = query.filter(|query| !query.is_empty()).map(|query| format!("?{query}")).unwrap_or_default();
    if let Some(inside) = rest.strip_prefix("api/") {
        return Some(format!("/apps/{project}/{inside}{query}"));
    }
    if rest == "media" {
        return Some(format!("/projects/{project}/media{query}"));
    }
    let file = if rest.is_empty() || rest.ends_with('/') { format!("{rest}index.html") } else { rest.to_string() };
    Some(format!("/projects/{project}/page/{file}"))
}

pub fn capped_range(range: &str) -> String {
    let Some(start) = range.strip_prefix("bytes=").and_then(|value| value.strip_suffix('-')).and_then(|value| value.parse::<u64>().ok()) else {
        return range.to_string();
    };
    format!("bytes={start}-{}", start + CHUNK_BYTES - 1)
}

fn answer(status: StatusCode, content_type: &str, body: Vec<u8>) -> Response<Vec<u8>> {
    Response::builder()
        .status(status)
        .header(header::CONTENT_TYPE, content_type)
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
        .body(body)
        .unwrap_or_default()
}

pub async fn handle(app: AppHandle, request: Request<Vec<u8>>) -> Response<Vec<u8>> {
    let uri = request.uri().clone();
    let path = uri.path().trim_start_matches('/');
    let (key, rest) = path.split_once('/').unwrap_or((path, ""));

    let not_found = || answer(StatusCode::NOT_FOUND, "application/json", br#"{"code":"not-found"}"#.to_vec());
    let Some(project) = project_of(&app, key) else { return not_found() };
    let Some(target) = core_path(&project, rest, uri.query()) else { return not_found() };
    let Ok(origin) = api::origin(&app) else { return answer(StatusCode::SERVICE_UNAVAILABLE, "application/json", br#"{"code":"no-server"}"#.to_vec()) };
    let Some(token) = session::token(&app) else { return answer(StatusCode::UNAUTHORIZED, "application/json", br#"{"code":"unauthorized"}"#.to_vec()) };

    if request.method() == tauri::http::Method::OPTIONS {
        return Response::builder()
            .status(StatusCode::NO_CONTENT)
            .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
            .header(header::ACCESS_CONTROL_ALLOW_METHODS, "GET, POST, PUT, DELETE")
            .header(header::ACCESS_CONTROL_ALLOW_HEADERS, "content-type")
            .body(Vec::new())
            .unwrap_or_default();
    }
    let Ok(method) = Method::from_bytes(request.method().as_str().as_bytes()) else { return not_found() };
    if !matches!(method, Method::GET | Method::POST | Method::PUT | Method::DELETE) {
        return not_found();
    }

    let mut outgoing = api::streaming_client().request(method.clone(), format!("{origin}/api{target}")).bearer_auth(token);
    for name in FORWARDED_REQUEST {
        if let Some(value) = request.headers().get(&name).and_then(|value| value.to_str().ok()) {
            let value = if name == header::RANGE { capped_range(value) } else { value.to_string() };
            outgoing = outgoing.header(name.as_str(), value);
        }
    }
    if !matches!(method, Method::GET | Method::DELETE) {
        outgoing = outgoing.body(request.into_body());
    }

    let Ok(response) = outgoing.send().await else {
        return answer(StatusCode::BAD_GATEWAY, "application/json", br#"{"code":"network"}"#.to_vec());
    };
    if response.status() == reqwest::StatusCode::UNAUTHORIZED {
        session::end(&app, "unauthorized");
    }
    let mut builder = Response::builder()
        .status(response.status().as_u16())
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
        .header(header::CACHE_CONTROL, "no-store");
    for name in FORWARDED_RESPONSE {
        if let Some(value) = response.headers().get(name.as_str()).and_then(|value| value.to_str().ok()) {
            builder = builder.header(name, value);
        }
    }
    let body = response.bytes().await.map(|bytes| bytes.to_vec()).unwrap_or_default();
    builder.body(body).unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_page_paths_to_the_core() {
        assert_eq!(core_path("cinema", "", None).as_deref(), Some("/projects/cinema/page/index.html"));
        assert_eq!(core_path("cinema", "css/site.css", None).as_deref(), Some("/projects/cinema/page/css/site.css"));
        assert_eq!(core_path("cinema", "api/videos", Some("page=2")).as_deref(), Some("/apps/cinema/videos?page=2"));
        assert_eq!(core_path("cinema", "media", Some("volume=tank%2Fvideos&path=%2Ftrip.mp4")).as_deref(), Some("/projects/cinema/media?volume=tank%2Fvideos&path=%2Ftrip.mp4"));
        assert_eq!(core_path("cinema", "../settings", None), None);
        assert_eq!(core_path("cinema", "a//b", None), None);
    }

    #[test]
    fn caps_open_ended_ranges() {
        assert_eq!(capped_range("bytes=0-"), format!("bytes=0-{}", CHUNK_BYTES - 1));
        assert_eq!(capped_range("bytes=100-200"), "bytes=100-200");
    }

    #[test]
    fn checks_project_ids() {
        assert!(is_project_id("cinema"));
        assert!(!is_project_id("Cinema"));
        assert!(!is_project_id("c"));
        assert!(!is_project_id("../x"));
    }
}