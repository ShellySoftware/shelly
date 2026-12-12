import { command, subscribe } from "@/api/tauri.api";

export interface TaskbarState {
	isSupported: boolean;
	isEnabled: boolean;
}

const UNSUPPORTED: TaskbarState = { isSupported: false, isEnabled: false };

export const taskbarApi = {
	state: (): Promise<TaskbarState> => command<TaskbarState>("taskbar_state", {}, () => Promise.resolve(UNSUPPORTED)),
	set: (isEnabled: boolean): Promise<TaskbarState> => command<TaskbarState>("taskbar_set", { isEnabled }, () => Promise.resolve(UNSUPPORTED)),
	openShelly: (): Promise<void> => command<void>("taskbar_open_shelly", {}, () => Promise.resolve()),
	onChanged: (handler: (state: TaskbarState) => void): (() => void) => subscribe<TaskbarState>("taskbar:changed", handler)
}