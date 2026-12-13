use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use std::sync::Mutex;
use tauri::http::{header, HeaderValue, Request, Response, StatusCode};
use tauri::{AppHandle, Manager};

use crate::application::session;
use crate::backend::api::{self, ApiError};
use crate::backend::pages;

pub const SCHEME: &str = "shelly-file";
const PREVIEW_LIMIT: usize = 8;
const DEV_ORIGIN: &str = "http://localhost:5180";
const APP_ORIGINS: [&str; 3] = ["http://tauri.localhost", "https://tauri.localhost", "tauri://localhost"];
const FORWARDED_RESPONSE: [header::HeaderName; 3] = [header::CONTENT_TYPE, header::CONTENT_RANGE, header::ACCEPT_RANGES];

struct Preview {
    key: String,
    volume: String,
    path: String
}

#[derive(Default)]
pub struct Previews(Mutex<Vec<Preview>>);

pub fn open(app: &AppHandle, volume: &str, path: &str) -> Result<String, ApiError> {
    if volume.is_empty() || path.is_empty() || volume.len() > 130 || path.len() > 1024 {
        return Err(ApiError::new(0, "invalid-input"));
    }
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).map_err(|_| ApiError::new(0, "unknown"))?;
    let key = URL_SAFE_NO_PAD.encode(bytes);
    let previews = app.state::<Previews>();
    let mut open = previews.0.lock().map_err(|_| ApiError::new(0, "unknown"))?;
    open.push(Preview { key: key.clone(), volume: volume.to_string(), path: path.to_string() });
    let extra = open.len().saturating_sub(PREVIEW_LIMIT);
    open.drain(..extra);
    Ok(if cfg!(windows) { format!("http://{SCHEME}.localhost/{key}") } else { format!("{SCHEME}://localhost/{key}") })
}

pub fn close(app: &AppHandle, url: &str) {
    let Some(key) = url.split_once("localhost/").map(|(_, rest)| rest.split(['/', '?']).next().unwrap_or_default().to_string()) else { return };
    if let Ok(mut open) = app.state::<Previews>().0.lock() {
        open.retain(|preview| preview.key != key);
    }
}

fn target_of(app: &AppHandle, key: &str) -> Option<(String, String)> {
    let previews = app.state::<Previews>();
    let open = previews.0.lock().ok()?;
    open.iter().find(|preview| preview.key == key).map(|preview| (preview.volume.clone(), preview.path.clone()))
}

fn allowed_origin(request: &Request<Vec<u8>>) -> Option<HeaderValue> {
    let origin = request.headers().get(header::ORIGIN)?;
    let text = origin.to_str().ok()?;
    (APP_ORIGINS.contains(&text) || (cfg!(debug_assertions) && text == DEV_ORIGIN)).then(|| origin.clone())
}

fn answer(status: StatusCode, origin: Option<&HeaderValue>) -> Response<Vec<u8>> {
    let mut builder = Response::builder().status(status).header(header::CONTENT_TYPE, "application/json");
    if let Some(origin) = origin {
        builder = builder.header(header::ACCESS_CONTROL_ALLOW_ORIGIN, origin.clone());
    }
    builder.body(Vec::new()).unwrap_or_default()
}

pub async fn handle(app: AppHandle, request: Request<Vec<u8>>) -> Response<Vec<u8>> {
    let origin = allowed_origin(&request);
    let key = request.uri().path().trim_start_matches('/').split('/').next().unwrap_or_default().to_string();
    if request.method() == tauri::http::Method::OPTIONS {
        let Some(origin) = &origin else { return answer(StatusCode::FORBIDDEN, None) };
        return Response::builder()
            .status(StatusCode::NO_CONTENT)
            .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, origin.clone())
            .header(header::ACCESS_CONTROL_ALLOW_METHODS, "GET")
            .header(header::ACCESS_CONTROL_ALLOW_HEADERS, "range")
            .body(Vec::new())
            .unwrap_or_default();
    }
    if request.method() != tauri::http::Method::GET {
        return answer(StatusCode::NOT_FOUND, origin.as_ref());
    }
    let Some((volume, path)) = target_of(&app, &key) else { return answer(StatusCode::NOT_FOUND, origin.as_ref()) };
    let Ok(origin_url) = api::origin(&app) else { return answer(StatusCode::SERVICE_UNAVAILABLE, origin.as_ref()) };
    let Some(token) = session::token(&app) else { return answer(StatusCode::UNAUTHORIZED, origin.as_ref()) };
    let Ok(url) = reqwest::Url::parse_with_params(&format!("{origin_url}/api/files/content"), &[("volume", volume.as_str()), ("path", path.as_str())]) else {
        return answer(StatusCode::NOT_FOUND, origin.as_ref());
    };
    let mut outgoing = api::streaming_client().get(url).bearer_auth(token);
    if let Some(range) = request.headers().get(header::RANGE).and_then(|value| value.to_str().ok()) {
        outgoing = outgoing.header(header::RANGE.as_str(), pages::capped_range(range));
    }
    let Ok(response) = outgoing.send().await else { return answer(StatusCode::BAD_GATEWAY, origin.as_ref()) };
    if response.status() == reqwest::StatusCode::UNAUTHORIZED {
        session::end(&app, "unauthorized");
    }
    let mut builder = Response::builder()
        .status(response.status().as_u16())
        .header(header::CACHE_CONTROL, "no-store")
        .header("x-content-type-options", "nosniff");
    if let Some(origin) = &origin {
        builder = builder.header(header::ACCESS_CONTROL_ALLOW_ORIGIN, origin.clone()).header(header::ACCESS_CONTROL_EXPOSE_HEADERS, "content-range");
    }
    for name in FORWARDED_RESPONSE {
        if let Some(value) = response.headers().get(name.as_str()).and_then(|value| value.to_str().ok()) {
            builder = builder.header(name, value);
        }
    }
    let kind = response.headers().get(header::CONTENT_TYPE.as_str()).and_then(|value| value.to_str().ok()).unwrap_or_default().to_ascii_lowercase();
    if kind.contains("html") || kind.contains("xml") || kind.contains("svg") || kind.contains("javascript") {
        builder = builder.header(header::CONTENT_SECURITY_POLICY, "sandbox");
    }
    let body = response.bytes().await.map(|bytes| bytes.to_vec()).unwrap_or_default();
    builder.body(body).unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_app_may_read_previews() {
        let from = |origin: &str| Request::builder().header(header::ORIGIN, origin).body(Vec::new()).unwrap();
        assert!(allowed_origin(&from("http://tauri.localhost")).is_some());
        assert!(allowed_origin(&from("tauri://localhost")).is_some());
        assert!(allowed_origin(&from("http://shelly-app.localhost")).is_none());
        assert!(allowed_origin(&Request::builder().body(Vec::new()).unwrap()).is_none());
    }
}