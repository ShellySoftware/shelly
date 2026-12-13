import { call } from "@/api/http.api";
import { subscribe } from "@/api/tauri.api";

export interface InstallTarget {
	host: string;
	user: string;
	password: string;
	fingerprint: string | null;
	withZfs: boolean;
}

export interface Installed {
	address: string;
	setupKey: string | null;
}

export interface LocalServerState {
	isSupported: boolean;
	hasWsl: boolean;
	isInstalled: boolean;
	isRunning: boolean;
}

export interface InstallProgress {
	step?: string;
	line?: string;
}

export const installApi = {
	run: (target: InstallTarget) => call<Installed>("install_server", { ...target }),
	localState: () => call<LocalServerState>("local_server_state"),
	runLocal: () => call<Installed>("local_server_install"),
	startLocal: (port: number) => call<void>("local_server_start", { port }),
	stopLocal: () => call<void>("local_server_stop"),
	removeLocal: () => call<void>("local_server_remove"),
	onProgress: (handler: (progress: InstallProgress) => void) => subscribe<InstallProgress>("install:progress", handler)
}