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

export interface InstallProgress {
	step?: string;
	line?: string;
}

export const installApi = {
	run: (target: InstallTarget) => call<Installed>("install_server", { ...target }),
	onProgress: (handler: (progress: InstallProgress) => void) => subscribe<InstallProgress>("install:progress", handler)
}