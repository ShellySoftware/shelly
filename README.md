<div align="center">

<img src=".github/assets/logo.png" width="96" height="96" alt="Shelly">

# Shelly

**Your own home server, set up from one desktop app.**

Files, photos, backups and the apps you build yourself — on a computer you own, without the terminal.

[![Latest release](https://img.shields.io/github/v/release/ShellySoftware/shelly?filter=v*&label=app&color=ff3b3b)](https://github.com/ShellySoftware/shelly/releases/latest)
[![Core release](https://img.shields.io/github/v/release/ShellySoftware/shelly?filter=core-v*&label=core&color=111111)](https://github.com/ShellySoftware/shelly/releases)
[![Platforms](https://img.shields.io/badge/Windows%20·%20macOS%20·%20Linux-3b82f6)](#download)
[![License: MIT](https://img.shields.io/badge/license-MIT-22c55e)](LICENSE)

[Download](#download) · [Features](#features) · [Build a project](#build-your-own-project) · [Development](#development) · [SDK](https://github.com/ShellySoftware/shelly-sdk)

<br>

<picture>
	<source media="(prefers-color-scheme: dark)" srcset=".github/assets/overview-dark.png">
	<img src=".github/assets/overview-light.png" alt="The Shelly overview: free space, running projects, tasks and storage" width="100%">
</picture>

</div>

## What is Shelly?

Shelly turns a spare PC or mini computer into a home server and lets you run it from a desktop app. You point the app at the computer once, Shelly installs everything it needs over SSH, and from then on you manage files, disks, backups and your own apps from the same window — at home or away.

- **No terminal.** Installing, updating, restoring and adding disks are buttons, not commands.
- **Your data stays home.** Files live on your disks in a ZFS pool with restore points and encrypted cloud copies.
- **Apps you write yourself.** A built-in editor, TypeScript checks, Git and one-click deploy for small apps that run next to your files.

## Features

|  |  |
| --- | --- |
| 🗂️ **Files** | Browse, upload, share by link and preview photos, video, audio, PDF, Office files, books, archives, fonts and 3D models right in the app. |
| 💽 **Storage** | ZFS pools, disk health with SMART, mirrors, adding and replacing disks, external S3-compatible storage. |
| ⏪ **Restore points** | Hourly and daily snapshots of every volume and a restore of any file or folder in two clicks. |
| ☁️ **Backups** | Encrypted copies of chosen folders to the cloud and a one-file backup of the whole server. |
| 🧩 **Projects** | Small apps with their own page, API, jobs, settings and SQLite database, isolated in containers with only the permissions you grant. |
| 💻 **Editor** | Code editor with TypeScript errors, completions, Prettier, search, a Problems panel, a terminal and Git — no setup on your computer. |
| 🌐 **Access from anywhere** | Local network, `shelly.local`, Tailscale, and Cloudflare Tunnel for public project sites on your own domain. |
| 🔔 **Devices and notifications** | Play media on a TV or speaker, get notified about disks, backups and project events. |
| 🔒 **Security** | Two-factor sign-in, sessions you can end, signed updates for both the app and the server. |

<table>
	<tr>
		<td width="50%">
			<picture>
				<source media="(prefers-color-scheme: dark)" srcset=".github/assets/editor-dark.png">
				<img src=".github/assets/editor-light.png" alt="The project editor with TypeScript checks and SDK documentation">
			</picture>
			<p align="center"><b>Editor</b> — write, check and deploy a project without leaving the app.</p>
		</td>
		<td width="50%">
			<picture>
				<source media="(prefers-color-scheme: dark)" srcset=".github/assets/viewer-dark.png">
				<img src=".github/assets/viewer-light.png" alt="A photo preview with camera details">
			</picture>
			<p align="center"><b>Files</b> — preview almost any file, with EXIF for photos.</p>
		</td>
	</tr>
	<tr>
		<td colspan="2">
			<picture>
				<source media="(prefers-color-scheme: dark)" srcset=".github/assets/projects-dark.png">
				<img src=".github/assets/projects-light.png" alt="Project settings, status and controls">
			</picture>
			<p align="center"><b>Projects</b> — settings, logs, API, domains and permissions for every app on the server.</p>
		</td>
	</tr>
</table>

## Download

Get the app for your system from the [latest release](https://github.com/ShellySoftware/shelly/releases/latest): `.msi` / `.exe` for Windows, `.dmg` for macOS and `.AppImage` / `.deb` for Linux.

**The server** can be any 64-bit computer with **Ubuntu** or **Debian** that you can reach over SSH. Open the app, choose *Install Shelly on a computer in the network*, enter its address, user and password — Shelly downloads the latest signed core, installs Docker, Node.js and optionally ZFS, and starts itself. It usually takes 5–15 minutes. Updates for the app and for the server come separately and are offered in the app.

## Build your own project

A project is a folder with a `shelly.config.ts`, server code in `src/main.ts` and an optional page in `ui/`. Create one from a template in the app, import an existing repository, or write it from scratch:

```ts
import { defineProject, allow, setting } from "@shelly/sdk";

export default defineProject({
	id: "photo-inbox",
	permissions: [allow.volume("tank/photos"), allow.jobs(), allow.notifications()],
	settings: {
		keepDays: setting.number({ min: 1, max: 365, default: 30 })
	}
})
```

```ts
import { http, jobs, notifications, settings, storage } from "@shelly/sdk";

const photos = storage.volume("tank/photos");

http.get("/inbox", async () => photos.list("inbox"));

jobs.every("tidy-inbox", "1h", async () => {
	const files = await photos.list("inbox");
	if (files.length > 100) await notifications.send(`${files.length} photos wait in the inbox`);
})
```

The [Shelly SDK](https://github.com/ShellySoftware/shelly-sdk) gives projects HTTP routes, a SQLite database, a key-value store, background jobs, settings, files on your volumes, devices and notifications.

## Development

The app is [Tauri 2](https://tauri.app) with React and TypeScript. It needs the SDK types next to it:

```sh
git clone https://github.com/ShellySoftware/shelly.git
git clone https://github.com/ShellySoftware/shelly-sdk.git
cd shelly
npm ci
npm run tauri dev
```

`npm run preview:ui` opens the interface in a browser with sample data and no server, which is handy for UI work. Point a development build at your own server from the sign-in screen.

## Releases

The app and the server core are released separately from this repository:

| Tag | What | Contents |
| --- | --- | --- |
| `v*` | Shelly app | Installers, `latest.json` for in-app updates, `shelly-release.json` |
| `core-v*` | Shelly core | `shelly-core-<version>.tar.gz`, its signature and `shelly-release.json` |

Both are signed with the same key; the app and the core refuse updates that are not. Each release can name the lowest version of the other part it needs.

## License

The Shelly app and the [SDK](https://github.com/ShellySoftware/shelly-sdk) are open source under the [MIT License](LICENSE). The server core is distributed as signed builds under the Shelly Core License, which comes inside every core release — it is free to use on your own computers.