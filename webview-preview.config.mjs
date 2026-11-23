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
				if (window.__previewServerDown) throw { status: 0, code: "network", details: {} };
				window.__previewNoServer = false;
				return `http://${address.replace(/^https?:\/\//, "")}`;
			},
			server_forget: () => {
				window.__previewNoServer = true;
				return null;
			},
			session_is_signed_in: () => !!window.__previewSignedIn,
			session_sign_out: () => {
				window.__previewSignedIn = false;
				return null;
			},
			realtime_is_connected: () => true,
			api_request: ({ method, path, body }) => {
				if (window.__previewServerDown) throw { status: 0, code: "network", details: {} };
				if (method === "GET" && path === "/owner/state") return { isSetUp: !window.__previewNotSetUp };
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
					};
				}
				if (method === "POST" && path === "/settings/password" && body.current === "wrong") throw { status: 401, code: "invalid-credentials", details: {} };
				if (method === "POST" && path === "/settings/recovery-codes") return { recoveryCodes: ["m4qk-7xpd", "t9rw-2fgh", "c3zb-p8jn", "x2ve-5kqm", "hy7r-uq4a", "n8vd-6wsb", "b5kz-3mpe", "q9ft-4rxh", "z6gy-2nwc", "e7dm-9kpt"] };
				if (method === "POST" && path === "/settings/server/name") return { name: body.name };
				if (method === "POST" && path === "/settings/notifications") return { isEnabled: body.isEnabled };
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
					const owner = { en: "owner", ru: "владелец" };
					const core = { en: "core", ru: "ядро" };
					const entries = [
						[6, 0.2, "security", owner, "Signed in", "Вход выполнен", "Shelly · Laptop · 192.168.1.31", false],
						[5, 0.3, "security", owner, "Wrong code on sign-in", "Неверный код при входе", "Shelly · Laptop · 192.168.1.31", true],
						[4, 5, "action", owner, "The server was renamed", "Сервер переименован", "Shelly → Home server", false],
						[3, 26, "security", owner, "A session was ended", "Сессия завершена", "Shelly · Phone · 192.168.1.40", false],
						[2, 96, "security", owner, "Signed in", "Вход выполнен", "Shelly · Desktop · 192.168.1.24", false],
						[1, 96.1, "system", core, "The server started", "Сервер запущен", "Shelly 0.1.0", false]
					].map(([id, hoursAgo, kind, source, en, ru, details, isFailed]) => ({ id, at: now - hoursAgo * hour, kind, text: { en, ru }, source, details, isFailed }));
					const params = new URLSearchParams(path.split("?")[1] ?? "");
					const kind = params.get("kind");
					const needle = (params.get("query") ?? "").toLowerCase();
					const found = entries.filter(entry => (!kind || entry.kind === kind)
						&& (!needle || `${entry.text.en} ${entry.text.ru} ${entry.details ?? ""}`.toLowerCase().includes(needle)));
					return { entries: found, hasMore: false };
				}
				if (method === "POST" && path === "/owner/setup/start") {
					return {
						setupToken: "preview-setup-token-preview-setup-token-xx",
						otpauthUrl: "otpauth://totp/Shelly:owner?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Shelly&algorithm=SHA1&digits=6&period=30"
					};
				}
				throw { status: 404, code: "not-found", details: {} };
			},
			owner_setup_finish: () => ({ recoveryCodes: ["k7qm-2xpa", "9rtd-4fgh", "wm3z-p6jn", "c2xe-7kqb", "hy5r-tq4m", "n6vd-3wsa", "b4kz-2mpe", "q7ft-5rxh", "z3gy-6nwc", "e5dm-7kpt"] }),
			owner_sign_in: () => {
				if (window.__previewWrongCode) throw { status: 401, code: "invalid-credentials", details: {} };
				window.__previewSignedIn = true;
				return null;
			}
		}
	},
	size: "1200x760",
	out: ".tmp/webview-preview"
}