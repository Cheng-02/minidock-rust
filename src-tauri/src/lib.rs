use std::path::PathBuf;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, LogicalPosition, LogicalSize, Manager, WebviewBuilder, WebviewUrl, Window};
use url::Url;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Bounds {
    x: f64,
    y: f64,
    width: f64,
    height: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct PersistedState {
    pinned: Vec<String>,
    theme: String,
}

impl Default for PersistedState {
    fn default() -> Self {
        Self {
            pinned: [
                "chatgpt", "gemini", "claude", "deepseek", "kimi", "doubao", "qwen", "grok",
            ]
            .iter()
            .map(|id| id.to_string())
            .collect(),
            theme: "dark".to_string(),
        }
    }
}

fn state_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|error| format!("cannot resolve app config dir: {error}"))?;
    std::fs::create_dir_all(&dir).map_err(|error| format!("cannot create app config dir: {error}"))?;
    Ok(dir.join("state.json"))
}

#[tauri::command]
fn load_state(app: AppHandle) -> Result<PersistedState, String> {
    let path = state_path(&app)?;
    match std::fs::read_to_string(&path) {
        Ok(raw) => serde_json::from_str(&raw).map_err(|error| format!("invalid state.json: {error}")),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(PersistedState::default()),
        Err(error) => Err(format!("cannot read state.json: {error}")),
    }
}

#[tauri::command]
fn save_state(app: AppHandle, state: PersistedState) -> Result<(), String> {
    let path = state_path(&app)?;
    let raw = serde_json::to_string_pretty(&state).map_err(|error| format!("cannot serialize state: {error}"))?;
    std::fs::write(&path, raw).map_err(|error| format!("cannot write state.json: {error}"))
}

fn validate_url(raw: &str) -> Result<Url, String> {
    let url = Url::parse(raw).map_err(|error| format!("invalid URL: {error}"))?;
    match url.scheme() {
        "http" | "https" => Ok(url),
        other => Err(format!("unsupported URL scheme: {other}")),
    }
}

fn safe_bounds(bounds: Bounds) -> (f64, f64, f64, f64) {
    let x = bounds.x.max(0.0);
    let y = bounds.y.max(0.0);
    let width = bounds.width.max(1.0);
    let height = bounds.height.max(1.0);
    (x, y, width, height)
}

fn is_app_label(label: &str) -> bool {
    label.starts_with("app-") && label.len() <= 80 && label[4..].chars().all(|c| c.is_ascii_alphanumeric() || c == '-')
}

/// Show one mini app, creating its isolated child webview on first use.
///
/// `profile_identifier` maps to a WebView2 profile, so every app keeps its own
/// cookies/localStorage/IndexedDB even though they share one window.
#[tauri::command]
async fn show_app(window: Window, label: String, url: String, bounds: Bounds) -> Result<(), String> {
    if !is_app_label(&label) {
        return Err(format!("invalid app label: {label}"));
    }
    let parsed = validate_url(&url)?;
    let (x, y, width, height) = safe_bounds(bounds);

    let existing = window.webviews().into_iter().find(|webview| webview.label() == label);
    let webview = match existing {
        Some(webview) => webview,
        None => {
            let profile = *Uuid::new_v5(&Uuid::NAMESPACE_URL, label.as_bytes()).as_bytes();
            let builder = WebviewBuilder::new(label.clone(), WebviewUrl::External(parsed))
                .profile_identifier(profile);
            window
                .add_child(
                    builder,
                    LogicalPosition::new(x, y),
                    LogicalSize::new(width, height),
                )
                .map_err(|error| format!("cannot create webview: {error}"))?
        }
    };

    for other in window.webviews() {
        if !is_app_label(other.label()) {
            continue;
        }
        if other.label() == label {
            other.show().map_err(|error| format!("cannot show app: {error}"))?;
        } else {
            let _ = other.hide();
        }
    }

    webview
        .set_position(LogicalPosition::new(x, y))
        .map_err(|error| format!("cannot position app: {error}"))?;
    webview
        .set_size(LogicalSize::new(width, height))
        .map_err(|error| format!("cannot resize app: {error}"))?;
    Ok(())
}

#[tauri::command]
fn hide_apps(window: Window) -> Result<(), String> {
    for webview in window.webviews() {
        if is_app_label(webview.label()) {
            let _ = webview.hide();
        }
    }
    Ok(())
}

#[tauri::command]
fn layout_apps(window: Window, bounds: Bounds) -> Result<(), String> {
    let (x, y, width, height) = safe_bounds(bounds);
    for webview in window.webviews() {
        if !is_app_label(webview.label()) {
            continue;
        }
        let _ = webview.set_position(LogicalPosition::new(x, y));
        let _ = webview.set_size(LogicalSize::new(width, height));
    }
    Ok(())
}

#[tauri::command]
fn close_app(window: Window, label: String) -> Result<(), String> {
    if !is_app_label(&label) {
        return Err(format!("invalid app label: {label}"));
    }
    if let Some(webview) = window.webviews().into_iter().find(|webview| webview.label() == label) {
        webview
            .close()
            .map_err(|error| format!("cannot close app: {error}"))?;
    }
    Ok(())
}

pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            load_state,
            save_state,
            show_app,
            hide_apps,
            layout_apps,
            close_app
        ])
        .run(tauri::generate_context!())
        .expect("error while running MiniDock");
}
