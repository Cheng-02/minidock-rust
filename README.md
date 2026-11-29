# MiniDock Rust

A Windows-only Tauri 2 rewrite of [MiniDock](https://github.com/Cheng-02/cherry-studio-mini-app):
a lightweight dock for AI web apps. Each mini app is a normal website loaded in its own
child webview with an isolated WebView2 profile, so logins never leak between sites.

![Launchpad](docs/launchpad.png)

## Why this repo exists

The Electron build carries a Chromium runtime and a Node main process. On Windows the
system already ships WebView2, so a Tauri shell can reuse it and keep only:

- a small Rust host (window + tabs + layout)
- the React launchpad / catalog UI
- one isolated WebView2 profile per mini app (`profile_identifier`)

## What works (MVP)

- Launchpad with pinned apps, persisted in `state.json` under the app config dir
- Catalog overlay: pin/unpin, open apps
- Tab bar: open, switch, close; home button returns to the launchpad
- Per-app cookie isolation through `WebviewBuilder::profile_identifier`
- Window resize keeps the active child webview aligned below the tab bar
- Light/dark theme toggle

## Not there yet

- Mini app install/update, permission review and activity log
- Custom URLs / local mini app packages
- Auto-update (builds are unsigned)
- macOS/Linux (WebView2 profile isolation is Windows-specific today)

## Current measurements (2026-11-29, Windows 11)

- NSIS installer: ~2 MB (WebView2 runtime is part of Windows)
- Idle after closing every tab: ~490 MB working set across the WebView2 processes
- Two sites open (ChatGPT hidden + Gemini visible): ~760 MB working set
- Main process itself: ~40 MB

So the shell is dramatically smaller and starts faster, but WebView2 keeps a Chromium-class
browser process alive, and memory is in the same range as the Electron build. This repo is
about the smaller install and the simpler Rust surface, not a memory miracle.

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
