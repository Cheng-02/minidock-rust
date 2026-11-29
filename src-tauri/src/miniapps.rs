use std::collections::BTreeMap;
use std::fs::{self, File};
use std::io::Read;
use std::path::{Component, Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::{AppHandle, State};
use tauri_plugin_notification::NotificationExt;
use tiny_http::{Header, Method, Response, Server, StatusCode};
use zip::ZipArchive;

const MAX_PACKAGE_BYTES: u64 = 50 * 1024 * 1024;
const MAX_EXTRACTED_BYTES: u64 = 100 * 1024 * 1024;
const MAX_MANIFEST_BYTES: u64 = 256 * 1024;
const MAX_ENTRIES: usize = 2000;
const MAX_ACTIVITY: usize = 500;
const MAX_STORAGE_BYTES: usize = 2 * 1024 * 1024;

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Activity {
    pub app_id: String,
    pub kind: String,
    pub detail: String,
    pub at: u64,
}

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserApp {
    pub id: String,
    pub name: String,
    pub source: String,
    pub url: Option<String>,
    pub version: Option<String>,
    pub previous_version: Option<String>,
    pub entry: Option<String>,
    pub current_dir: Option<String>,
    pub previous_dir: Option<String>,
    pub icon_path: Option<String>,
    pub permissions: Vec<String>,
    pub optional_permissions: Vec<String>,
    pub granted: Vec<String>,
    pub update_url: Option<String>,
    pub installed_at: u64,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UserAppView {
    pub id: String,
    pub name: String,
    pub source: String,
    pub url: Option<String>,
    pub version: Option<String>,
    pub entry_url: Option<String>,
    pub icon_url: Option<String>,
    pub permissions: Vec<String>,
    pub optional_permissions: Vec<String>,
    pub granted: Vec<String>,
    pub has_previous: bool,
    pub update_url: Option<String>,
    pub installed_at: u64,
}

#[derive(Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Store {
    apps: Vec<UserApp>,
    activity: Vec<Activity>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PackagePreview {
    pub id: String,
    pub name: String,
    pub version: String,
    pub entry: String,
    pub permissions: Vec<String>,
    pub optional_permissions: Vec<String>,
    pub is_update: bool,
    pub current_version: Option<String>,
    pub added_permissions: Vec<String>,
    pub icon_path: Option<String>,
}

#[derive(Deserialize)]
struct RawIcon {
    path: String,
}

#[derive(Deserialize)]
struct RawUpdate {
    url: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawManifest {
    id: String,
    name: Value,
    version: String,
    entry: String,
    #[serde(default)]
    permissions: Vec<String>,
    #[serde(default)]
    optional_permissions: Vec<String>,
    #[serde(default)]
    icon: Option<RawIcon>,
    #[serde(default)]
    update: Option<RawUpdate>,
}

#[derive(Deserialize)]
struct BridgeRequest {
    method: String,
    #[serde(default)]
    args: Value,
}

pub struct MiniAppManager {
    root: PathBuf,
    store_path: PathBuf,
    store: Store,
    app: AppHandle,
    port: u16,
    notifications_enabled: bool,
}

fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn valid_id(id: &str) -> bool {
    if id.is_empty() || id.len() > 120 {
        return false;
    }
    if !id
        .chars()
        .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-' || c == '.')
    {
        return false;
    }
    if id.starts_with(['-', '.']) || id.ends_with(['-', '.']) || id.contains("..") {
        return false;
    }
    let first = id.split('.').next().unwrap_or("");
    !matches!(
        first,
        "con"
            | "prn"
            | "aux"
            | "nul"
            | "com1"
            | "com2"
            | "com3"
            | "com4"
            | "com5"
            | "com6"
            | "com7"
            | "com8"
            | "com9"
            | "lpt1"
            | "lpt2"
            | "lpt3"
            | "lpt4"
            | "lpt5"
            | "lpt6"
            | "lpt7"
            | "lpt8"
            | "lpt9"
    )
}

fn safe_relative(raw: &str) -> Option<PathBuf> {
    let path = Path::new(raw);
    if raw.is_empty() || raw.starts_with('/') || raw.contains('\\') {
        return None;
    }
    for component in path.components() {
        match component {
            Component::Normal(part) => {
                if part == "__cherry" {
                    return None;
                }
            }
            _ => return None,
        }
    }
    Some(path.to_path_buf())
}

fn localized(value: &Value, locale: &str) -> Option<String> {
    match value {
        Value::String(s) => Some(s.clone()),
        Value::Object(map) => map
            .get(locale)
            .or_else(|| map.get("zh"))
            .or_else(|| map.get("en"))
            .and_then(|v| v.as_str())
            .map(str::to_string),
        _ => None,
    }
}

impl MiniAppManager {
    pub fn new(root: PathBuf, app: AppHandle) -> Result<Self, String> {
        fs::create_dir_all(root.join("MiniApps").join("packages"))
            .map_err(|error| format!("cannot create package dir: {error}"))?;
        fs::create_dir_all(root.join("MiniApps").join("data"))
            .map_err(|error| format!("cannot create data dir: {error}"))?;
        let store_path = root.join("miniapps.json");
        let store = match fs::read_to_string(&store_path) {
            Ok(raw) => serde_json::from_str(&raw).unwrap_or_default(),
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => Store::default(),
            Err(error) => return Err(format!("cannot read miniapps.json: {error}")),
        };
        Ok(Self {
            root,
            store_path,
            store,
            app,
            port: 0,
            notifications_enabled: true,
        })
    }

    fn save(&self) -> Result<(), String> {
        let raw = serde_json::to_string_pretty(&self.store)
            .map_err(|error| format!("cannot serialize miniapps: {error}"))?;
        fs::write(&self.store_path, raw)
            .map_err(|error| format!("cannot write miniapps.json: {error}"))
    }

    fn log(&mut self, app_id: &str, kind: &str, detail: impl Into<String>) {
        self.store.activity.push(Activity {
            app_id: app_id.to_string(),
            kind: kind.to_string(),
            detail: detail.into(),
            at: now(),
        });
        let overflow = self.store.activity.len().saturating_sub(MAX_ACTIVITY);
        if overflow > 0 {
            self.store.activity.drain(0..overflow);
        }
    }

    fn view(&self, app: &UserApp) -> UserAppView {
        let entry_url = match (&app.source[..], &app.current_dir, &app.entry) {
            ("package", Some(_), Some(entry)) if self.port > 0 => Some(format!(
                "http://127.0.0.1:{}/app/{}/{}",
                self.port, app.id, entry
            )),
            _ => app.url.clone(),
        };
        let icon_url = app.icon_path.as_ref().and_then(|icon| {
            if self.port == 0 {
                None
            } else {
                Some(format!(
                    "http://127.0.0.1:{}/app/{}/{}",
                    self.port, app.id, icon
                ))
            }
        });
        UserAppView {
            id: app.id.clone(),
            name: app.name.clone(),
            source: app.source.clone(),
            url: app.url.clone(),
            version: app.version.clone(),
            entry_url,
            icon_url,
            permissions: app.permissions.clone(),
            optional_permissions: app.optional_permissions.clone(),
            granted: app.granted.clone(),
            has_previous: app.previous_dir.is_some(),
            update_url: app.update_url.clone(),
            installed_at: app.installed_at,
        }
    }

    fn find(&self, id: &str) -> Option<&UserApp> {
        self.store.apps.iter().find(|app| app.id == id)
    }

    fn current_dir(&self, id: &str) -> Option<PathBuf> {
        self.find(id)
            .and_then(|app| app.current_dir.as_ref())
            .map(PathBuf::from)
    }

    pub fn profile_dir(&self, id: &str) -> PathBuf {
        self.root.join("MiniApps").join("profiles").join(id)
    }

    fn data_dir(&self, id: &str) -> PathBuf {
        self.root.join("MiniApps").join("data").join(id)
    }

    fn read_manifest(path: &Path) -> Result<(RawManifest, String), String> {
        let metadata = fs::metadata(path).map_err(|error| format!("cannot read package: {error}"))?;
        if metadata.len() > MAX_PACKAGE_BYTES {
            return Err("package is larger than 50 MB".into());
        }
        let file = File::open(path).map_err(|error| format!("cannot open package: {error}"))?;
        let mut archive = ZipArchive::new(file).map_err(|error| format!("invalid zip: {error}"))?;
        if archive.len() > MAX_ENTRIES {
            return Err("package has too many entries".into());
        }
        let names: Vec<String> = (0..archive.len())
            .filter_map(|index| {
                archive
                    .by_index(index)
                    .ok()
                    .map(|file| file.name().to_string())
            })
            .collect();
        let prefix = if names.iter().any(|name| name == "manifest.json") {
            String::new()
        } else {
            let tops: std::collections::BTreeSet<&str> = names
                .iter()
                .map(|name| name.split('/').next().unwrap_or(""))
                .collect();
            if tops.len() == 1 {
                let only = *tops.iter().next().unwrap();
                if names
                    .iter()
                    .any(|name| name == &format!("{only}/manifest.json"))
                {
                    format!("{only}/")
                } else {
                    return Err("package is missing manifest.json at its root".into());
                }
            } else {
                return Err("package is missing manifest.json at its root".into());
            }
        };
        let mut file = archive
            .by_name(&format!("{prefix}manifest.json"))
            .map_err(|_| "package is missing manifest.json".to_string())?;
        if file.size() > MAX_MANIFEST_BYTES {
            return Err("manifest is larger than 256 KB".into());
        }
        let mut raw = Vec::new();
        file.read_to_end(&mut raw)
            .map_err(|error| format!("cannot read manifest: {error}"))?;
        let manifest: RawManifest =
            serde_json::from_slice(&raw).map_err(|error| format!("invalid manifest: {error}"))?;
        Ok((manifest, prefix))
    }

    fn validate_manifest(manifest: &RawManifest) -> Result<(), String> {
        if !valid_id(&manifest.id) {
            return Err("invalid mini app id".into());
        }
        semver::Version::parse(&manifest.version)
            .map_err(|_| "version must be valid semver".to_string())?;
        if safe_relative(&manifest.entry).is_none() {
            return Err("invalid entry path".into());
        }
        if manifest.permissions.len() > 32 || manifest.optional_permissions.len() > 32 {
            return Err("too many permissions".into());
        }
        if localized(&manifest.name, "zh").is_none() {
            return Err("manifest name is missing".into());
        }
        if let Some(icon) = &manifest.icon {
            if safe_relative(&icon.path).is_none() {
                return Err("invalid icon path".into());
            }
        }
        Ok(())
    }

    fn store_file(&self, id: &str) -> PathBuf {
        self.data_dir(id).join("storage.json")
    }

    fn read_storage(&self, id: &str) -> BTreeMap<String, String> {
        fs::read_to_string(self.store_file(id))
            .ok()
            .and_then(|raw| serde_json::from_str(&raw).ok())
            .unwrap_or_default()
    }

    fn write_storage(&self, id: &str, storage: &BTreeMap<String, String>) -> Result<(), String> {
        let dir = self.data_dir(id);
        fs::create_dir_all(&dir).map_err(|error| format!("cannot create app data: {error}"))?;
        let raw = serde_json::to_string_pretty(storage)
            .map_err(|error| format!("cannot serialize storage: {error}"))?;
        if raw.len() > MAX_STORAGE_BYTES {
            return Err("storage quota exceeded".into());
        }
        fs::write(self.store_file(id), raw)
            .map_err(|error| format!("cannot write storage: {error}"))
    }

    fn permission_allowed(&self, app: &UserApp, method: &str) -> bool {
        match method {
            "app.getInfo" | "app.getPermissions" => true,
            "storage.usage" => app.granted.iter().any(|p| p.starts_with("storage.")),
            _ => app.granted.iter().any(|p| p == method),
        }
    }

    fn bridge(&mut self, id: &str, request: BridgeRequest) -> Result<Value, String> {
        let app = self
            .find(id)
            .cloned()
            .ok_or_else(|| "unknown mini app".to_string())?;
        if app.source != "package" {
            return Err("bridge is only available to packaged mini apps".into());
        }
        if !self.permission_allowed(&app, &request.method) {
            self.log(
                id,
                "denied",
                format!("{} (permission not granted)", request.method),
            );
            return Err(format!("permission not granted: {}", request.method));
        }
        match request.method.as_str() {
            "app.getInfo" => Ok(json!({ "id": app.id, "name": app.name, "version": app.version })),
            "app.getPermissions" => Ok(json!({
                "granted": app.granted,
                "optional": app.optional_permissions
            })),
            "storage.get" => {
                let key = request.args.get("key").and_then(Value::as_str).unwrap_or("");
                Ok(json!(self.read_storage(id).get(key).cloned()))
            }
            "storage.set" => {
                let key = request.args.get("key").and_then(Value::as_str).unwrap_or("");
                let value = request.args.get("value").and_then(Value::as_str).unwrap_or("");
                if key.is_empty() || key.len() > 128 || value.len() > 200_000 {
                    return Err("invalid storage key or value".into());
                }
                let mut storage = self.read_storage(id);
                storage.insert(key.to_string(), value.to_string());
                self.write_storage(id, &storage)?;
                Ok(Value::Null)
            }
            "storage.delete" => {
                let key = request.args.get("key").and_then(Value::as_str).unwrap_or("");
                let mut storage = self.read_storage(id);
                storage.remove(key);
                self.write_storage(id, &storage)?;
                Ok(Value::Null)
            }
            "storage.keys" => Ok(json!(self
                .read_storage(id)
                .keys()
                .cloned()
                .collect::<Vec<_>>())),
            "storage.usage" => {
                let size = fs::metadata(self.store_file(id))
                    .map(|m| m.len())
                    .unwrap_or(0);
                Ok(json!({ "bytes": size }))
            }
            "notification.show" => {
                if !self.notifications_enabled {
                    return Err("notifications are disabled".into());
                }
                let title = request
                    .args
                    .get("title")
                    .and_then(Value::as_str)
                    .unwrap_or("")
                    .trim();
                let body = request
                    .args
                    .get("body")
                    .and_then(Value::as_str)
                    .unwrap_or("")
                    .trim();
                if title.is_empty() && body.is_empty() {
                    return Err("notification is empty".into());
                }
                self.app
                    .notification()
                    .builder()
                    .title(title.chars().take(80).collect::<String>())
                    .body(body.chars().take(200).collect::<String>())
                    .show()
                    .map_err(|error| format!("cannot show notification: {error}"))?;
                self.log(id, "notification", title.to_string());
                Ok(Value::Null)
            }
            other => Err(format!("unsupported bridge method: {other}")),
        }
    }

    fn bridge_script(&self, id: &str) -> Option<String> {
        let app = self.find(id)?;
        if app.source != "package" {
            return None;
        }
        let id_literal = serde_json::to_string(&app.id).ok()?;
        Some(format!(
            r#"
(() => {{
  if (window.__minidockBridge) return;
  const appId = {id_literal};
  async function call(method, args) {{
    const response = await fetch('/bridge/' + encodeURIComponent(appId), {{
      method: 'POST',
      headers: {{ 'content-type': 'application/json' }},
      body: JSON.stringify({{ method, args: args || {{}} }})
    }});
    const payload = await response.json();
    if (!payload.ok) throw new Error(payload.error || 'bridge call failed');
    return payload.data;
  }}
  Object.defineProperty(window, 'cherry', {{
    value: {{
      app: {{ getInfo: () => call('app.getInfo'), getPermissions: () => call('app.getPermissions') }},
      storage: {{
        get: (key) => call('storage.get', {{ key }}),
        set: (key, value) => call('storage.set', {{ key, value }}),
        delete: (key) => call('storage.delete', {{ key }}),
        keys: () => call('storage.keys'),
        usage: () => call('storage.usage')
      }},
      notification: {{ show: (params) => call('notification.show', params || {{}}) }},
      on: () => () => {{}}
    }},
    configurable: false
  }});
  window.__minidockBridge = true;
}})();
"#
        ))
    }
}

fn content_type(path: &Path) -> &'static str {
    match path.extension().and_then(|ext| ext.to_str()).unwrap_or("") {
        "html" | "htm" => "text/html; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "ico" => "image/x-icon",
        "woff" => "font/woff",
        "woff2" => "font/woff2",
        "ttf" => "font/ttf",
        "wasm" => "application/wasm",
        "txt" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

fn serve_file(request: tiny_http::Request, state: Arc<Mutex<MiniAppManager>>, path: &str) {
    let mut parts = path.trim_start_matches("/app/").splitn(2, '/');
    let id = parts.next().unwrap_or("");
    let rel = parts.next().unwrap_or("");
    let base = {
        let manager = state.lock().unwrap();
        manager.current_dir(id)
    };
    let Some(base) = base else {
        let _ = request.respond(Response::from_string("not found").with_status_code(404));
        return;
    };
    let Some(relative) = safe_relative(rel) else {
        let _ = request.respond(Response::from_string("bad path").with_status_code(400));
        return;
    };
    let target = base.join(relative);
    let Ok(real) = fs::canonicalize(&target) else {
        let _ = request.respond(Response::from_string("not found").with_status_code(404));
        return;
    };
    let Ok(real_base) = fs::canonicalize(&base) else {
        let _ = request.respond(Response::from_string("not found").with_status_code(404));
        return;
    };
    if !real.starts_with(&real_base) || !real.is_file() {
        let _ = request.respond(Response::from_string("not found").with_status_code(404));
        return;
    }
    let data = match fs::read(&real) {
        Ok(data) => data,
        Err(_) => {
            let _ = request.respond(Response::from_string("read error").with_status_code(500));
            return;
        }
    };
    let header = Header::from_bytes("Content-Type", content_type(&real)).unwrap();
    let response = Response::from_data(data)
        .with_header(header)
        .with_header(Header::from_bytes("Cache-Control", "no-store").unwrap());
    let _ = request.respond(response);
}

fn serve_bridge(mut request: tiny_http::Request, state: Arc<Mutex<MiniAppManager>>, path: &str) {
    let id = path.trim_start_matches("/bridge/").to_string();
    let mut body = Vec::new();
    if request
        .as_reader()
        .take(1_048_576)
        .read_to_end(&mut body)
        .is_err()
    {
        let _ = request.respond(Response::from_string(
            r#"{"ok":false,"error":"bad body"}"#,
        ));
        return;
    }
    let payload: Result<BridgeRequest, _> = serde_json::from_slice(&body);
    let result = match payload {
        Ok(payload) => {
            let mut manager = state.lock().unwrap();
            manager.bridge(&id, payload)
        }
        Err(error) => Err(format!("invalid bridge request: {error}")),
    };
    let (status, body) = match result {
        Ok(data) => (StatusCode(200), json!({ "ok": true, "data": data })),
        Err(error) => (StatusCode(400), json!({ "ok": false, "error": error })),
    };
    let header = Header::from_bytes("Content-Type", "application/json").unwrap();
    let response = Response::from_string(body.to_string())
        .with_status_code(status)
        .with_header(header);
    let _ = request.respond(response);
}

pub fn start_server(state: Arc<Mutex<MiniAppManager>>) -> Result<u16, String> {
    let server = Server::http("127.0.0.1:0")
        .map_err(|error| format!("cannot start mini app server: {error}"))?;
    let port = server
        .server_addr()
        .to_ip()
        .ok_or_else(|| "mini app server has no TCP address".to_string())?
        .port();
    thread::spawn(move || {
        for request in server.incoming_requests() {
            let url = request.url().to_string();
            let path = url.split('?').next().unwrap_or("").to_string();
            if path.starts_with("/app/") {
                serve_file(request, state.clone(), &path);
            } else if path.starts_with("/bridge/") && *request.method() == Method::Post {
                serve_bridge(request, state.clone(), &path);
            } else {
                let _ = request.respond(Response::from_string("not found").with_status_code(404));
            }
        }
    });
    Ok(port)
}

#[tauri::command]
pub fn list_user_apps(
    state: State<'_, Arc<Mutex<MiniAppManager>>>,
) -> Result<Vec<UserAppView>, String> {
    let manager = state.lock().unwrap();
    Ok(manager
        .store
        .apps
        .iter()
        .map(|app| manager.view(app))
        .collect())
}

#[tauri::command]
pub fn add_url_app(
    state: State<'_, Arc<Mutex<MiniAppManager>>>,
    name: String,
    url: String,
) -> Result<UserAppView, String> {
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
        .map(|c| {
            if c.is_ascii_alphanumeric() {
                c.to_ascii_lowercase()
            } else {
                '-'
            }
        })
        .collect::<String>()
        .trim_matches('-')
        .chars()
        .take(24)
        .collect::<String>();
    let base = if base.is_empty() {
        "custom".to_string()
    } else {
        base
    };
    let mut id = format!("url-{base}");
    let mut suffix = 1;
    while manager.store.apps.iter().any(|app| app.id == id) {
        suffix += 1;
        id = format!("url-{base}-{suffix}");
    }
    let app = UserApp {
        id: id.clone(),
        name,
        source: "url".into(),
        url: Some(parsed.to_string()),
        version: None,
        previous_version: None,
        entry: None,
        current_dir: None,
        previous_dir: None,
        icon_path: None,
        permissions: vec![],
        optional_permissions: vec![],
        granted: vec![],
        update_url: None,
        installed_at: now(),
    };
    manager.store.apps.push(app.clone());
    manager.log(&id, "install", "custom URL added");
    manager.save()?;
    Ok(manager.view(&app))
}

#[tauri::command]
pub fn remove_app(
    state: State<'_, Arc<Mutex<MiniAppManager>>>,
    id: String,
    delete_data: bool,
) -> Result<(), String> {
    let mut manager = state.lock().unwrap();
    let Some(index) = manager.store.apps.iter().position(|app| app.id == id) else {
        return Err("app not found".into());
    };
    let app = manager.store.apps.remove(index);
    if let Some(dir) = app.current_dir {
        let _ = fs::remove_dir_all(dir);
    }
    if let Some(dir) = app.previous_dir {
        let _ = fs::remove_dir_all(dir);
    }
    if delete_data {
        let _ = fs::remove_dir_all(manager.data_dir(&id));
    }
    manager.log(
        &id,
        "uninstall",
        if delete_data {
            "app and data removed"
        } else {
            "app removed"
        },
    );
    manager.save()
}

#[tauri::command]
pub fn inspect_package(
    state: State<'_, Arc<Mutex<MiniAppManager>>>,
    path: String,
) -> Result<PackagePreview, String> {
    let (manifest, _) = MiniAppManager::read_manifest(Path::new(&path))?;
    MiniAppManager::validate_manifest(&manifest)?;
    let manager = state.lock().unwrap();
    let existing = manager.find(&manifest.id);
    let current_version = existing.and_then(|app| app.version.clone());
    let existing_permissions: Vec<String> = existing
        .map(|app| app.permissions.clone())
        .unwrap_or_default();
    let added_permissions = manifest
        .permissions
        .iter()
        .filter(|permission| !existing_permissions.contains(permission))
        .cloned()
        .collect();
    Ok(PackagePreview {
        id: manifest.id.clone(),
        name: localized(&manifest.name, "zh").unwrap_or_else(|| manifest.id.clone()),
        version: manifest.version.clone(),
        entry: manifest.entry.clone(),
        permissions: manifest.permissions.clone(),
        optional_permissions: manifest.optional_permissions.clone(),
        is_update: existing.is_some(),
        current_version,
        added_permissions,
        icon_path: manifest.icon.as_ref().map(|icon| icon.path.clone()),
    })
}

#[tauri::command]
pub fn install_package(
    state: State<'_, Arc<Mutex<MiniAppManager>>>,
    path: String,
    granted: Vec<String>,
) -> Result<UserAppView, String> {
    let (manifest, prefix) = MiniAppManager::read_manifest(Path::new(&path))?;
    MiniAppManager::validate_manifest(&manifest)?;
    for permission in &manifest.permissions {
        if !granted.contains(permission) {
            return Err(format!("required permission not granted: {permission}"));
        }
    }
    let version =
        semver::Version::parse(&manifest.version).map_err(|_| "invalid version".to_string())?;
    let mut manager = state.lock().unwrap();
    let existing_index = manager
        .store
        .apps
        .iter()
        .position(|app| app.id == manifest.id);
    if let Some(index) = existing_index {
        if let Some(current) = manager.store.apps[index].version.as_ref() {
            if let Ok(current_version) = semver::Version::parse(current) {
                if version < current_version {
                    return Err(format!(
                        "version {} is older than installed {}",
                        version, current_version
                    ));
                }
            }
        }
    }

    let staging = manager
        .root
        .join("MiniApps")
        .join("packages")
        .join(format!(".staging-{}-{}", manifest.id, now()));
    let _ = fs::remove_dir_all(&staging);
    fs::create_dir_all(&staging).map_err(|error| format!("cannot create staging dir: {error}"))?;

    let file = File::open(&path).map_err(|error| format!("cannot open package: {error}"))?;
    let mut archive = ZipArchive::new(file).map_err(|error| format!("invalid zip: {error}"))?;
    let mut total: u64 = 0;
    for index in 0..archive.len() {
        let mut entry = archive
            .by_index(index)
            .map_err(|error| format!("cannot read archive entry: {error}"))?;
        let name = entry.name().to_string();
        if !name.starts_with(&prefix) {
            continue;
        }
        let rel = &name[prefix.len()..];
        if rel.is_empty() {
            continue;
        }
        if let Some(mode) = entry.unix_mode() {
            if mode & 0o170000 == 0o120000 {
                let _ = fs::remove_dir_all(&staging);
                return Err(format!("symbolic link in package: {rel}"));
            }
        }
        let Some(relative) = safe_relative(rel) else {
            let _ = fs::remove_dir_all(&staging);
            return Err(format!("unsafe path in package: {rel}"));
        };
        total += entry.size();
        if total > MAX_EXTRACTED_BYTES {
            let _ = fs::remove_dir_all(&staging);
            return Err("package expands beyond 100 MB".into());
        }
        let target = staging.join(relative);
        if name.ends_with('/') {
            fs::create_dir_all(&target).map_err(|error| format!("cannot create dir: {error}"))?;
            continue;
        }
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent).map_err(|error| format!("cannot create dir: {error}"))?;
        }
        let mut out =
            File::create(&target).map_err(|error| format!("cannot write file: {error}"))?;
        std::io::copy(&mut entry, &mut out)
            .map_err(|error| format!("cannot extract file: {error}"))?;
    }

    let target = manager
        .root
        .join("MiniApps")
        .join("packages")
        .join(&manifest.id)
        .join(&manifest.version);
    let target_parent = target.parent().unwrap();
    fs::create_dir_all(target_parent)
        .map_err(|error| format!("cannot create package dir: {error}"))?;
    let old_current = if let Some(index) = existing_index {
        manager.store.apps[index].current_dir.clone()
    } else {
        None
    };
    if target.exists() {
        fs::remove_dir_all(&target)
            .map_err(|error| format!("cannot replace package: {error}"))?;
    }
    fs::rename(&staging, &target).map_err(|error| format!("cannot install package: {error}"))?;
    let app_name = localized(&manifest.name, "zh").unwrap_or_else(|| manifest.id.clone());
    let mut app = if let Some(index) = existing_index {
        manager.store.apps.remove(index)
    } else {
        UserApp {
            id: manifest.id.clone(),
            name: app_name.clone(),
            source: "package".into(),
            url: None,
            version: None,
            previous_version: None,
            entry: None,
            current_dir: None,
            previous_dir: None,
            icon_path: None,
            permissions: vec![],
            optional_permissions: vec![],
            granted: vec![],
            update_url: None,
            installed_at: now(),
        }
    };
    if let Some(previous) = old_current {
        if previous != target.to_string_lossy() {
            app.previous_dir = Some(previous);
            app.previous_version = app.version.clone();
        }
    }
    app.name = app_name;
    app.version = Some(manifest.version.clone());
    app.entry = Some(manifest.entry.clone());
    app.current_dir = Some(target.to_string_lossy().into_owned());
    app.icon_path = manifest.icon.as_ref().map(|icon| icon.path.clone());
    app.permissions = manifest.permissions.clone();
    app.optional_permissions = manifest.optional_permissions.clone();
    app.granted = {
        let mut all = granted.clone();
        all.sort();
        all.dedup();
        all
    };
    app.update_url = manifest.update.as_ref().map(|update| update.url.clone());
    let is_update = existing_index.is_some();
    manager.store.apps.push(app.clone());
    manager.log(
        &manifest.id,
        if is_update { "update" } else { "install" },
        format!("v{}", manifest.version),
    );
    if manager.notifications_enabled {
        let _ = manager
            .app
            .notification()
            .builder()
            .title(if is_update {
                "MiniDock 更新完成"
            } else {
                "MiniDock 安装完成"
            })
            .body(format!("{} v{}", app.name, manifest.version))
            .show();
    }
    manager.save()?;
    Ok(manager.view(&app))
}

#[tauri::command]
pub fn rollback_app(
    state: State<'_, Arc<Mutex<MiniAppManager>>>,
    id: String,
) -> Result<UserAppView, String> {
    let mut manager = state.lock().unwrap();
    let Some(index) = manager
        .store
        .apps
        .iter()
        .position(|app| app.id == id)
    else {
        return Err("app not found".into());
    };
    let (current, previous, current_version, previous_version) = {
        let app = &manager.store.apps[index];
        (
            app.current_dir.clone(),
            app.previous_dir.clone(),
            app.version.clone(),
            app.previous_version.clone(),
        )
    };
    let (Some(current), Some(previous)) = (current, previous) else {
        return Err("no previous version to roll back to".into());
    };
    if !Path::new(&previous).is_dir() {
        return Err("previous package directory is missing".into());
    }
    {
        let app = &mut manager.store.apps[index];
        app.current_dir = Some(previous);
        app.previous_dir = Some(current);
        app.version = previous_version;
        app.previous_version = current_version;
    }
    let app = manager.store.apps[index].clone();
    manager.log(
        &id,
        "rollback",
        format!("now v{}", app.version.clone().unwrap_or_default()),
    );
    manager.save()?;
    Ok(manager.view(&app))
}

#[tauri::command]
pub fn list_activity(
    state: State<'_, Arc<Mutex<MiniAppManager>>>,
    id: Option<String>,
    limit: Option<usize>,
) -> Result<Vec<Activity>, String> {
    let manager = state.lock().unwrap();
    let mut items: Vec<Activity> = manager
        .store
        .activity
        .iter()
        .filter(|entry| id.as_ref().map(|id| &entry.app_id == id).unwrap_or(true))
        .cloned()
        .collect();
    items.sort_by(|a, b| b.at.cmp(&a.at));
    items.truncate(limit.unwrap_or(100));
    Ok(items)
}

#[tauri::command]
pub fn set_app_permissions(
    state: State<'_, Arc<Mutex<MiniAppManager>>>,
    id: String,
    granted: Vec<String>,
) -> Result<UserAppView, String> {
    let mut manager = state.lock().unwrap();
    let Some(index) = manager
        .store
        .apps
        .iter()
        .position(|app| app.id == id)
    else {
        return Err("app not found".into());
    };
    let required = manager.store.apps[index].permissions.clone();
    for permission in &required {
        if !granted.contains(permission) {
            return Err(format!("required permission cannot be revoked: {permission}"));
        }
    }
    let mut next = granted;
    next.sort();
    next.dedup();
    manager.store.apps[index].granted = next;
    manager.log(&id, "permissions", "permissions updated");
    manager.save()?;
    Ok(manager.view(&manager.store.apps[index]))
}

#[tauri::command]
pub fn set_notifications_enabled(
    state: State<'_, Arc<Mutex<MiniAppManager>>>,
    enabled: bool,
) -> Result<(), String> {
    state.lock().unwrap().notifications_enabled = enabled;
    Ok(())
}

pub fn bridge_script_for(state: &Arc<Mutex<MiniAppManager>>, id: &str) -> Option<String> {
    state.lock().unwrap().bridge_script(id)
}

pub fn profile_dir_for(state: &Arc<Mutex<MiniAppManager>>, id: &str) -> PathBuf {
    state.lock().unwrap().profile_dir(id)
}

pub fn set_port(state: &Arc<Mutex<MiniAppManager>>, port: u16) {
    state.lock().unwrap().port = port;
}
