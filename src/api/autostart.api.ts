import { command, subscribe } from "@/api/tauri.api";

export interface AutostartState {
	isEnabled: boolean;
	isLocked: boolean;
}

export const autostartApi = {
	state: (): Promise<AutostartState | null> => command<AutostartState | null>("autostart_state", {}, () => Promise.resolve(null)),
	set: (isEnabled: boolean): Promise<AutostartState | null> => command<AutostartState | null>("autostart_set", { isEnabled }, () => Promise.resolve(null)),
	onChanged: (handler: (state: AutostartState) => void): (() => void) => subscribe<AutostartState>("autostart:changed", handler)
}