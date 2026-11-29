use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use tauri::State;

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserApp {
    pub id: String,
    pub name: String,
    pub url: String,
    pub installed_at: u64,
}

#[derive(Default, Serialize, Deserialize)]
struct Store {
    apps: Vec<UserApp>,
}

pub struct UserAppsManager {
    store_path: PathBuf,
    store: Store,
}

fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

impl UserAppsManager {
    pub fn new(root: PathBuf) -> Result<Self, String> {
        fs::create_dir_all(&root).map_err(|error| format!("cannot create app dir: {error}"))?;
        let store_path = root.join("url-apps.json");
        let store = match fs::read_to_string(&store_path) {
            Ok(raw) => serde_json::from_str(&raw).unwrap_or_default(),
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => Store::default(),
            Err(error) => return Err(format!("cannot read url-apps.json: {error}")),
        };
        Ok(Self { store_path, store })
    }

    fn save(&self) -> Result<(), String> {
        let raw = serde_json::to_string_pretty(&self.store)
            .map_err(|error| format!("cannot serialize URL apps: {error}"))?;
        fs::write(&self.store_path, raw).map_err(|error| format!("cannot write URL apps: {error}"))
    }
}

#[tauri::command]
pub fn list_user_apps(state: State<'_, Mutex<UserAppsManager>>) -> Vec<UserApp> {
    state.lock().unwrap().store.apps.clone()
}

#[tauri::command]
pub fn add_url_app(
    state: State<'_, Mutex<UserAppsManager>>,
    name: String,
    url: String,
) -> Result<UserApp, String> {
    let name = name.trim().to_string();
    if name.is_empty() || name.chars().count() > 64 {
        return Err("name must be 1-64 characters".into());
    }
    let parsed = url::Url::parse(&url).map_err(|error| format!("invalid URL: {error}"))?;
    if !matches!(parsed.scheme(), "http" | "https") {
        return Err("only http/https URLs are supported".into());
    }
    let mut manager = state.lock().unwrap();
    let base = name
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c.to_ascii_lowercase() } else { '-' })
        .collect::<String>()
        .trim_matches('-')
        .chars()
        .take(24)
        .collect::<String>();
    let base = if base.is_empty() { "custom".to_string() } else { base };
    let mut id = format!("url-{base}");
    let mut suffix = 1;
    while manager.store.apps.iter().any(|app| app.id == id) {
        suffix += 1;
        id = format!("url-{base}-{suffix}");
    }
    let app = UserApp { id, name, url: parsed.to_string(), installed_at: now() };
    manager.store.apps.push(app.clone());
    manager.save()?;
    Ok(app)
}

#[tauri::command]
pub fn remove_app(state: State<'_, Mutex<UserAppsManager>>, id: String) -> Result<(), String> {
    let mut manager = state.lock().unwrap();
    let Some(index) = manager.store.apps.iter().position(|app| app.id == id) else {
        return Err("app not found".into());
    };
    manager.store.apps.remove(index);
    manager.save()
}
