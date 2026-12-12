import { command, subscribe } from "@/api/tauri.api";

export type TaskbarPlatform = "windows" | "macos" | "kde" | "x11" | "gnome" | "other" | "web";

export interface TaskbarState {
	platform: TaskbarPlatform;
	isSupported: boolean;
	isEnabled: boolean;
}

const UNSUPPORTED: TaskbarState = { platform: "web", isSupported: false, isEnabled: false };

export const taskbarApi = {
	state: (): Promise<TaskbarState> => command<TaskbarState>("taskbar_state", {}, () => Promise.resolve(UNSUPPORTED)),
	set: (isEnabled: boolean): Promise<TaskbarState> => command<TaskbarState>("taskbar_set", { isEnabled }, () => Promise.resolve(UNSUPPORTED)),
	openShelly: (): Promise<void> => command<void>("taskbar_open_shelly", {}, () => Promise.resolve()),
	onChanged: (handler: (state: TaskbarState) => void): (() => void) => subscribe<TaskbarState>("taskbar:changed", handler)
}