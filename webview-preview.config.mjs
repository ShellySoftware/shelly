const RECOVERY_CODES = ["k7qm-2xpa", "9rtd-4fgh", "wm3z-p6jn", "c2xe-7kqb", "hy5r-tq4m", "n6vd-3wsa", "b4kz-2mpe", "q7ft-5rxh", "z3gy-6nwc", "e5dm-7kpt"];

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
			api_request: ({ method, path }) => {
				if (window.__previewServerDown) throw { status: 0, code: "network", details: {} };
				if (method === "GET" && path === "/owner/state") return { isSetUp: !window.__previewNotSetUp };
				if (method === "POST" && path === "/owner/setup/start") {
					return {
						setupToken: "preview-setup-token-preview-setup-token-xx",
						otpauthUrl: "otpauth://totp/Shelly:owner?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Shelly&algorithm=SHA1&digits=6&period=30"
					};
				}
				throw { status: 404, code: "not-found", details: {} };
			},
			owner_setup_finish: () => ({ recoveryCodes: RECOVERY_CODES }),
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