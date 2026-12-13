import { command } from "@/api/tauri.api";

export interface DeviceNotifications {
	isEnabled: boolean;
	isAllowed: boolean;
}

export interface Welcome {
	isNeeded: boolean;
	canAddToMenu: boolean;
}

export const appApi = {
	welcome: (): Promise<Welcome> => command<Welcome>("app_welcome", {}, () => Promise.resolve({ isNeeded: false, canAddToMenu: false })),
	finishWelcome: (isInMenu: boolean): Promise<void> => command<void>("app_finish_welcome", { isInMenu }, () => Promise.resolve()),
	setBackground: (color: string): Promise<void> => command<void>("app_set_background", { color }, () => Promise.resolve()),
	setLanguage: (language: string): Promise<void> => command<void>("app_set_language", { language }, () => Promise.resolve()),
	language: (): Promise<string | null> => command<string | null>("app_language", {}, () => Promise.resolve(null)),
	openGithub: (path: string): Promise<void> => command<void>("app_open_github", { path }, () => {
		window.open(`https://github.com${path}`, "_blank", "noopener");
		return Promise.resolve();
	}),
	deviceNotifications: (): Promise<DeviceNotifications | null> => command<DeviceNotifications | null>(
		"app_device_notifications", {}, () => Promise.resolve({ isEnabled: true, isAllowed: true })
	),
	setDeviceNotifications: (isEnabled: boolean): Promise<DeviceNotifications | null> => command<DeviceNotifications | null>(
		"app_set_device_notifications", { isEnabled }, () => Promise.resolve({ isEnabled, isAllowed: true })
	)
}