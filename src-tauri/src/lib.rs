use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

use serde::{Deserialize, Serialize};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, LogicalPosition, LogicalSize, Manager, State, WebviewBuilder, WebviewUrl, Window, WindowEvent};

mod miniapps;
use miniapps::MiniAppManager;
use url::Url;

static CLOSE_TO_TRAY: AtomicBool = AtomicBool::new(true);
static QUITTING: AtomicBool = AtomicBool::new(false);

fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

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
                "openai", "gemini", "anthropic", "deepseek", "moonshot", "doubao", "qwenlm", "grok",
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
    label.starts_with("app-") && label.len() <= 80 && label[4..]
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '/' || c == ':')
}

/// Show one mini app, creating its isolated child webview on first use.
///
/// `profile_identifier` maps to a WebView2 profile, so every app keeps its own
/// cookies/localStorage/IndexedDB even though they share one window.
#[tauri::command]
async fn show_app(
    window: Window,
    state: State<'_, Arc<Mutex<MiniAppManager>>>,
    label: String,
    app_id: Option<String>,
    url: String,
    bounds: Bounds,
) -> Result<(), String> {
    if !is_app_label(&label) {
        return Err(format!("invalid app label: {label}"));
    }
    let parsed = validate_url(&url)?;
    let (x, y, width, height) = safe_bounds(bounds);

    let existing = window.webviews().into_iter().find(|webview| webview.label() == label);
    let webview = match existing {
        Some(webview) => webview,
        None => {
            let app_id = app_id
                .clone()
                .unwrap_or_else(|| label.strip_prefix("app-").unwrap_or(&label).to_string());
            let bridge = miniapps::bridge_script_for(&state, &app_id);
            let profile_dir = miniapps::profile_dir_for(&state, &app_id);
            std::fs::create_dir_all(&profile_dir)
                .map_err(|error| format!("cannot create webview profile: {error}"))?;
            let mut builder = WebviewBuilder::new(label.clone(), WebviewUrl::External(parsed))
                .data_directory(profile_dir);
            if let Some(script) = bridge {
                builder = builder.initialization_script(script);
            }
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

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct AppPaths {
    data_dir: String,
    logs_dir: String,
}

#[tauri::command]
fn get_paths(app: AppHandle) -> Result<AppPaths, String> {
    let data_dir = app
        .path()
        .app_config_dir()
        .map_err(|error| format!("cannot resolve data dir: {error}"))?;
    let logs_dir = app
        .path()
        .app_log_dir()
        .map_err(|error| format!("cannot resolve logs dir: {error}"))?;
    let _ = std::fs::create_dir_all(&data_dir);
    let _ = std::fs::create_dir_all(&logs_dir);
    Ok(AppPaths {
        data_dir: data_dir.to_string_lossy().into_owned(),
        logs_dir: logs_dir.to_string_lossy().into_owned(),
    })
}

#[tauri::command]
fn open_path(path: String) -> Result<(), String> {
    let path = PathBuf::from(path);
    if !path.exists() {
        return Err(format!("path does not exist: {}", path.display()));
    }
    open::that(&path).map_err(|error| format!("cannot open path: {error}"))
}

#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    let url = validate_url(&url)?;
    open::that(url.as_str()).map_err(|error| format!("cannot open URL: {error}"))
}

#[tauri::command]
fn set_zoom(window: Window, scale: f64) -> Result<(), String> {
    let scale = scale.clamp(0.5, 2.0);
    for webview in window.webviews() {
        let _ = webview.set_zoom(scale);
    }
    Ok(())
}

#[tauri::command]
fn set_close_to_tray(enabled: bool) {
    CLOSE_TO_TRAY.store(enabled, Ordering::Relaxed);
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
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            show_main(app);
        }))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let root = app
                .path()
                .app_config_dir()
                .map_err(|error| format!("cannot resolve app config dir: {error}"))?;
            let manager = Arc::new(Mutex::new(MiniAppManager::new(root, app.handle().clone())?));
            let port = miniapps::start_server(manager.clone())?;
            miniapps::set_port(&manager, port);
            app.manage(manager);
            let show = MenuItem::with_id(app, "show", "显示主窗口", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "退出 MiniDock", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &quit])?;

            let mut tray = TrayIconBuilder::with_id("main-tray")
                .tooltip("MiniDock")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => show_main(app),
                    "quit" => {
                        QUITTING.store(true, Ordering::Relaxed);
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main(tray.app_handle());
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;

            if let Some(window) = app.get_webview_window("main") {
                let window_to_hide = window.clone();
                window.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        if CLOSE_TO_TRAY.load(Ordering::Relaxed)
                            && !QUITTING.load(Ordering::Relaxed)
                        {
                            api.prevent_close();
                            let _ = window_to_hide.hide();
                        }
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_state,
            save_state,
            show_app,
            hide_apps,
            layout_apps,
            close_app,
            get_paths,
            open_path,
            open_url,
            set_zoom,
            set_close_to_tray,
            miniapps::list_user_apps,
            miniapps::add_url_app,
            miniapps::remove_app,
            miniapps::inspect_package,
            miniapps::install_package,
            miniapps::rollback_app,
            miniapps::list_activity,
            miniapps::set_app_permissions,
            miniapps::set_notifications_enabled
        ])
        .run(tauri::generate_context!())
        .expect("error while running MiniDock");
}
