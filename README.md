# MiniDock Rust

A Windows-only Tauri 2 rewrite of [MiniDock](https://github.com/Cheng-02/cherry-studio-mini-app):
a lightweight dock for AI web apps. Each mini app is a normal website loaded in its own
child webview with an isolated WebView2 profile, so logins never leak between sites.

![Launchpad](docs/launchpad.png)
![Catalog](docs/catalog.png)

## Why this repo exists

The Electron build carries a Chromium runtime and a Node main process. On Windows the
system already ships WebView2, so a Tauri shell can reuse it and keep only:

- a small Rust host (window + tabs + layout)
- the React launchpad / catalog UI
- one isolated WebView2 profile per mini app (`profile_identifier`)

## What works

- Frameless window with the same shell as the Electron build: 50px sidebar rail,
  tab bar with icons/closes, custom window controls
- Launchpad with pinned apps, drag-free ordering by pin list and an 添加 tile
- Full 71-app builtin catalog with Chinese names, bundled brand icons, search,
  pin/unpin, and one-click open
- Per-app cookie isolation through `WebviewBuilder::profile_identifier`
- Tabs restore after restart; switching tabs hides/shows the child webviews;
  closing a tab destroys its webview (cookies survive in the profile)
- Close button hides to the system tray (toggle in 通用); the tray menu can show
  the window or quit, and launching the exe again focuses the existing instance
- Settings: 通用 (startup view / close to tray), 外观 (theme / accent / zoom), 通知 (placeholder),
  数据 (paths + open folder), 关于 (version + links)
- Light/dark/system theme, accent colour and zoom persisted in localStorage

## Mini app management

- **Custom URL**: add any http/https site; it runs in its own WebView2 profile
- **Local packages**: choose a `.miniapp`/`.zip` with a root `manifest.json`
  (id, localized name, semver, entry, permissions, optionalPermissions, icon,
  update). Packages are extracted with path/size/symlink checks into
  `MiniApps/packages/<id>/<version>`, served by a loopback HTTP server and
  loaded in the app's own profile
- **Update / rollback**: installing a newer semver keeps the previous directory;
  one click switches back. Reinstalling the same version does not fake a
  rollback point
- **Permission review**: required permissions are consented at install/update;
  optional permissions are opt-in and can be revoked in the manage dialog; the
  update dialog highlights newly added permissions
- **Activity log**: install/update/rollback/permission/notification/denied
  entries, capped at 500, shown per app
- **Bridge**: `cherry.app.getInfo/getPermissions`, `cherry.storage.*` and
  `cherry.notification.show`, all permission-gated server-side
- **System notifications**: install/update completion and app notifications
  through the Windows toast API; toggle in 通知
- Uninstall optionally deletes the app's stored data

## Not there yet

- Bridge coverage is storage + notification only; file/clipboard/network.fetch
  still return unsupported
- Manifest `network` host allowlists, icon/package sha256 verification and the
  official namespace rules from the Electron build are not enforced yet
- Web pages' own `Notification` API is not captured; only the bridge is
- Auto-update / Windows code signing: the updater needs a Tauri signing key and
  an update endpoint, and Authenticode needs a Windows certificate. Neither is
  configured, so builds remain unsigned and updates are manual
- macOS/Linux (WebView2 profile isolation is Windows-specific today)

## Requirements

- Windows 10/11 with WebView2 Runtime (101+ for profiles)
- Node 22+, pnpm
- Rust stable MSVC + Visual Studio C++ Build Tools

## Develop

```bash
pnpm install
pnpm tauri:dev
```

## Build

```bash
pnpm tauri:build
# NSIS installer: src-tauri/target/release/bundle/nsis/
```

## How the child webviews work

The main window hosts the React shell. Opening an app calls `show_app(label, url, bounds)`;
Rust creates a child webview (or reuses it), gives it a profile derived from the app id,
and hides the others:

```rust
let profile = *Uuid::new_v5(&Uuid::NAMESPACE_URL, label.as_bytes()).as_bytes();
let builder = WebviewBuilder::new(label, WebviewUrl::External(url))
    .profile_identifier(profile);
window.add_child(builder, position, size)?;
```

`layout_apps` and `hide_apps` keep the child webviews in sync with the tab bar and the
launchpad. Closing a tab closes the child; logging out is done by the site itself.

## License

MIT. The MiniDock icon and brand come from the Electron fork; Cherry Studio remains the
upstream project this design is derived from.
