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
	isPending: boolean;
}

export interface LocalMemory {
	limitGb: number | null;
	totalGb: number;
}

export interface InstallProgress {
	step?: string;
	line?: string;
}

export const installApi = {
	run: (target: InstallTarget) => call<Installed>("install_server", { ...target }),
	localState: () => call<LocalServerState>("local_server_state"),
	runLocal: () => call<Installed>("local_server_install"),
	enableWsl: () => call<"ready" | "restart">("local_server_enable_wsl"),
	restartComputer: () => call<void>("local_server_restart_computer"),
	startLocal: (port: number) => call<void>("local_server_start", { port }),
	localMemory: () => call<LocalMemory>("local_server_memory"),
	setLocalMemory: (limitGb: number | null, port: number) => call<LocalMemory>("local_server_set_memory", { limitGb, port }),
	stopLocal: () => call<void>("local_server_stop"),
	removeLocal: () => call<void>("local_server_remove"),
	onProgress: (handler: (progress: InstallProgress) => void) => subscribe<InstallProgress>("install:progress", handler)
}