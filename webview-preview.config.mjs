export default {
	baseUrl: "http://localhost:5181",
	server: {
		command: "node node_modules/vite/bin/vite.js --port 5181 --strictPort",
		port: 5181
	},
	tauri: {
		commands: {
			app_set_background: () => null,
			app_set_language: () => null,
			app_language: () => null,
			app_welcome: () => ({ isNeeded: false, canAddToMenu: false }),
			app_finish_welcome: () => null,
			show_window_menu: () => null,
			dialog_save_text: () => true,
			dialog_pick_files: () => [{ path: "/home/owner/report.pdf", name: "report.pdf", sizeBytes: 482113 }],
			dialog_pick_image: () => ({
				name: "logo.svg",
				sizeBytes: 164,
				dataUrl: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#16A34A"/><circle cx="16" cy="16" r="8" fill="#fff"/></svg>')}`
			}),
			editor_open: ({ project }) => {
				window.location.assign(`/editor/${project}`);
				return null;
			},
			server_address: () => (window.__previewNoServer ? null : "http://192.168.1.10:3100"),
			server_connect: ({ address }) => {
				if (window.__previewServerDown) throw { status: 0, code: "network", details: {} }
				window.__previewNoServer = false;
				return `http://${address.replace(/^https?:\/\//, "")}`;
			},
			server_forget: () => {
				window.__previewNoServer = true;
				return null;
			},
			server_list: () => (window.__previewNoServer ? [] : [
				{ key: "a1b2c3d4e5f60718", id: "5f3c9a12e07b4d68a1c2b3d4e5f60718", name: "Home server", address: "http://192.168.1.10:3100", isCurrent: true, isSignedIn: true },
				{ key: "0918273645aabbcc", id: "7c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f", name: "Дача", address: "http://shelly-7c1d2e.local:3100", isCurrent: false, isSignedIn: false }
			]),
			server_find: async () => {
				await new Promise(resolve => setTimeout(resolve, 600));
				return [];
			},
			server_switch: () => "http://192.168.1.10:3100",
			server_remove: () => null,
			server_locate: () => null,
			install_server: async ({ fingerprint }) => {
				const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
				if (!fingerprint) {
					await sleep(500);
					throw { status: 0, code: "confirm-host", details: { fingerprint: "SHA256:j36hcqbjeSBCD2pY3t9tD6g+MwmGJFg/x7EQw1pFERI" } }
				}
				const steps = [["download"], ["upload"], ["start"], ["system", "Get:1 http://deb.debian.org/debian bookworm InRelease [151 kB]"], ["docker", "Executing docker install script, commit: 6d9743e"], ["node", "Installing the NodeSource Node.js 22.x repo..."], ["settings"], ["core", "added 642 packages in 38s"]];
				const until = window.__previewInstallStop ?? steps.length;
				for (const [step, line] of steps.slice(0, until)) {
					window.__webviewPreview.emit("install:progress", { step });
					await sleep(window.__previewInstallDelay ?? 250);
					if (line) window.__webviewPreview.emit("install:progress", { line });
					await sleep(window.__previewInstallDelay ?? 250);
				}
				if (window.__previewInstallFails) {
					throw { status: 0, code: "install-failed", details: { message: "the core did not start, the log is above", log: ["@@step core", "added 642 packages in 38s", "> shelly-backend@0.1.0 build", "> nest build", "Nov 25 03:40:12 mini-pc node[4121]: Error: connect ECONNREFUSED 127.0.0.1:3306", "Nov 25 03:40:12 mini-pc systemd[1]: shelly.service: Main process exited, code=exited, status=1/FAILURE"] } }
				}
				window.__previewNoServer = false;
				window.__previewNotSetUp = true;
				return { address: "http://192.168.1.30:3100", setupKey: "K7QM-2XPA-9RTD" }
			},
			app_updates_check: () => ({
				current: "0.0.1",
				isConfigured: true,
				available: window.__previewAppUpdate === "none" || sessionStorage.getItem("previewUpdated") ? null : {
					version: "0.0.2",
					notes: [{ en: "Faster file previews and a fixed upload stall.", ru: "Быстрее превью файлов и исправлено зависание загрузки." }],
					isCritical: window.__previewAppUpdate === "critical",
					requiresCore: null
				},
				appRequiresCore: null,
				serverRequiresApp: null
			}),
			app_update_install: async () => {
				for (let done = 0; done <= 10; done++) {
					window.__webviewPreview.emit("app-update:progress", { downloaded: done * 4_200_000, total: 42_000_000 });
					await new Promise(resolve => setTimeout(resolve, 300));
				}
				if (window.__previewUpdateFails) throw { status: 0, code: "update-unavailable", details: {} }
				sessionStorage.setItem("previewUpdated", "1");
				window.location.reload();
				return null;
			},
			session_is_signed_in: () => !!window.__previewSignedIn,
			session_sign_out: () => {
				window.__previewSignedIn = false;
				return null;
			},
			realtime_is_connected: () => true,
			api_request: ({ method, path, body }) => {
				if (window.__previewServerDown || sessionStorage.getItem("previewServerDown")) throw { status: 0, code: "network", details: {} }
				if (method === "GET" && path === "/owner/state") return { isSetUp: !window.__previewNotSetUp }
				if (path === "/updates" || path === "/updates/check" || path === "/updates/install") {
					return {
						current: "0.1.0",
						available: window.__previewCoreUpdate === "none" ? null : { version: "0.1.1", notes: [{ en: "Closes a hole in public site links.", ru: "Закрыта дыра в ссылках публичных сайтов." }], isCritical: window.__previewCoreUpdate !== "regular", requiresApp: null },
						state: path === "/updates/install" ? "downloading" : "idle",
						error: null,
						checkedAt: Date.now() - 20 * 60 * 1000,
						canInstall: true,
						last: null
					}
				}
				if (method === "GET" && path === "/settings") {
					const now = Date.now();
					const hour = 60 * 60 * 1000;
					return {
						server: { name: "Home server", address: "192.168.1.10:3100", version: "0.1.0", startedAt: now - 96 * hour },
						security: { passwordChangedAt: now - 38 * 24 * hour, recoveryCodesLeft: 9 },
						sessions: [
							{ id: "0e1f9a2c-3b4d-4e5f-8a9b-0c1d2e3f4a5b", device: "Shelly · Desktop", address: "192.168.1.24", createdAt: now - 96 * hour, lastSeenAt: now, isCurrent: true },
							{ id: "5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f", device: "Shelly · Laptop", address: "192.168.1.31", createdAt: now - 6 * 24 * hour, lastSeenAt: now - 4 * hour, isCurrent: false }
						],
						notifications: { disk: true, "sign-in": true, "task-failed": true, "project-stopped": true, update: false },
						tunnel: null
					}
				}
				if (method === "POST" && path === "/settings/password" && body.current === "wrong") throw { status: 401, code: "invalid-credentials", details: {} }
				if (method === "POST" && path === "/settings/recovery-codes") return { recoveryCodes: ["m4qk-7xpd", "t9rw-2fgh", "c3zb-p8jn", "x2ve-5kqm", "hy7r-uq4a", "n8vd-6wsb", "b5kz-3mpe", "q9ft-4rxh", "z6gy-2nwc", "e7dm-9kpt"] }
				if (method === "POST" && path === "/settings/server/name") return { name: body.name }
				if (method === "POST" && path === "/settings/notifications") return { isEnabled: body.isEnabled }
				if (method === "POST" && ["/settings/password", "/sessions/end-others"].includes(path)) return null;
				if (method === "DELETE" && path.startsWith("/sessions/")) return null;
				if (method === "GET" && path === "/notifications") {
					const now = Date.now();
					return [
						{ id: "2", kind: "sign-in", title: { en: "New sign-in", ru: "Новый вход" }, text: { en: "Shelly · Laptop · 192.168.1.31", ru: "Shelly · Laptop · 192.168.1.31" }, at: now - 2 * 60 * 60 * 1000, isRead: false },
						{ id: "1", kind: "sign-in", title: { en: "New sign-in", ru: "Новый вход" }, text: { en: "Shelly · Desktop · 192.168.1.24", ru: "Shelly · Desktop · 192.168.1.24" }, at: now - 3 * 24 * 60 * 60 * 1000, isRead: true }
					];
				}
				if (method === "POST" && path === "/notifications/read-all") return null;
				if (method === "GET" && path.split("?")[0] === "/journal") {
					const hour = 60 * 60 * 1000;
					const now = Date.now();
					const owner = { en: "owner", ru: "владелец" }
					const core = { en: "core", ru: "ядро" }
					const entries = [
						[14, 0.1, "security", owner, "signed-in", "Signed in", "Вход выполнен", "Shelly · Laptop · 192.168.1.31", false],
						[13, 0.15, "security", owner, "sign-in-wrong-code", "Wrong code on sign-in", "Неверный код при входе", "Shelly · Laptop · 192.168.1.31", true],
						[12, 0.5, "action", owner, "project-deployed", "A new version of a project was deployed", "Выложена новая версия проекта", "photos · v4", false],
						[11, 1, "system", core, "backup-uploaded", "A scheduled backup was saved to external storage", "Резервная копия по расписанию сохранена во внешнее хранилище", "R2 backups · 34,6 MB", false],
						[10, 2, "system", core, "update-installed", "The server was updated", "Сервер обновлён", "0.1.0 → 0.1.1", false],
						[9, 3, "action", owner, "file-shared", "A file link was shared", "Создана ссылка на файл", "Documents/contract.pdf", false],
						[8, 4, "action", owner, "snapshot-taken", "A restore point was taken", "Создана точка восстановления", "tank@manual-2026-11-25", false],
						[7, 5, "action", owner, "server-renamed", "The server was renamed", "Сервер переименован", "Shelly → Home server", false],
						[6, 20, "action", owner, "device-added", "A device was added", "Добавлено устройство", "tv · Chromecast", false],
						[5, 22, "error", core, "project-failed", "A project failed to start", "Проект не запустился", "bot", true],
						[4, 24, "action", owner, "disk-attached", "A disk was attached", "Подключён диск", "WD Red Plus 4 TB", false],
						[3, 26, "security", owner, "session-ended", "A session was ended", "Сессия завершена", "Shelly · Phone · 192.168.1.40", false],
						[2, 96, "security", owner, "password-changed", "The password was changed", "Пароль изменён", null, false],
						[1, 96.1, "system", core, "server-started", "The server started", "Сервер запущен", "Shelly 0.1.0", false]
					].map(([id, hoursAgo, kind, source, event, en, ru, details, isFailed]) => ({ id, at: now - hoursAgo * hour, kind, event, text: { en, ru }, source, details, isFailed }));
					const params = new URLSearchParams(path.split("?")[1] ?? "");
					const kind = params.get("kind");
					const needle = (params.get("query") ?? "").toLowerCase();
					const found = entries.filter(entry => (!kind || entry.kind === kind)
						&& (!needle || `${entry.text.en} ${entry.text.ru} ${entry.details ?? ""}`.toLowerCase().includes(needle)));
					return { entries: found, hasMore: false }
				}
				if (method === "POST" && path === "/owner/setup/start") {
					return {
						setupToken: "preview-setup-token-preview-setup-token-xx",
						otpauthUrl: "otpauth://totp/Shelly:owner?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Shelly&algorithm=SHA1&digits=6&period=30"
					}
				}
				throw { status: 404, code: "not-found", details: {} }
			},
			owner_setup_finish: () => ({ recoveryCodes: ["k7qm-2xpa", "9rtd-4fgh", "wm3z-p6jn", "c2xe-7kqb", "hy5r-tq4m", "n6vd-3wsa", "b4kz-2mpe", "q7ft-5rxh", "z3gy-6nwc", "e5dm-7kpt"] }),
			owner_sign_in: () => {
				if (window.__previewWrongCode) throw { status: 401, code: "invalid-credentials", details: {} }
				window.__previewSignedIn = true;
				return null;
			}
		}
	},
	scenarios: {
		installFails: { globals: { __previewNoServer: true, __previewInstallFails: true, __previewInstallStop: 7 } },
		installing: { globals: { __previewNoServer: true, __previewInstallStop: 4 } },
		noServer: { globals: { __previewNoServer: true } },
		criticalApp: { globals: { __previewAppUpdate: "critical" } },
		criticalAppFails: { globals: { __previewAppUpdate: "critical", __previewUpdateFails: true } },
		noUpdates: { globals: { __previewAppUpdate: "none", __previewCoreUpdate: "none" } }
	},
	size: "1200x760",
	out: ".tmp/webview-preview"
}