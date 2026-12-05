# RomM Downloader

Desktop client for downloading games from a self-hosted [RomM](https://github.com/rommapp/romm) server.
Browse your library with covers, queue downloads, pause and resume them — on Linux and Windows.

> UI available in **English** and **Polish** — follows the system language, switchable in Settings.

## Features

- Multiple RomM servers (username/password login)
- Platform and game browsing with cover thumbnails, search and pagination
- Game details: large cover, description, regions, languages, tags
- Download queue with progress, speed and ETA; pause / resume / remove
- Queue survives app restarts; resume via HTTP `Range` when the server supports it
- Optional download speed limit
- Configurable download directory
- System tray (closing the window minimizes to tray)
- English and Polish UI (auto-detected, switchable in Settings)
- Dark theme

## Download

Grab a binary from [Releases](../../releases):

| OS | File |
|---|---|
| Linux x86_64 | `romm-downloader-linux-x86_64` — `chmod +x` and run |
| Windows x86_64 | `romm-downloader-windows-x86_64.exe` |

Requirements:
- **Linux:** `webkit2gtk-4.1` (Arch: `webkit2gtk-4.1`, Debian/Ubuntu: `libwebkit2gtk-4.1-0`) and GTK 3
- **Windows:** WebView2 runtime (preinstalled on Windows 10/11)

The Windows binary is not code-signed, so SmartScreen may warn about an unknown publisher
("More info" → "Run anyway").

Settings and the download queue are stored in `~/.config/romm-downloader/`
(`%AppData%\romm-downloader\` on Windows).

## Building

Requires Go, Node.js/npm and the [Wails v2 CLI](https://wails.io/docs/gettingstarted/installation).

```sh
# Linux
wails build -tags webkit2_41 -trimpath

# Windows (also cross-compiles from Linux)
wails build -platform windows/amd64 -trimpath
```

Output lands in `build/bin/`. For live development: `wails dev`.

## Translations

UI strings live in `frontend/src/i18n.tsx` (one dictionary per language). To add a language, copy the `en` block, translate it and register it in `dictionaries`; the tray menu labels are in `internal/tray/tray.go`. PRs welcome.

## Stack

Wails v2 — Go backend (`internal/romm` API client, `internal/download` queue) and React + TypeScript frontend.

## License

[MIT](LICENSE)
