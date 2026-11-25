import { command } from "@/api/tauri.api";

export interface DeviceNotifications {
	isEnabled: boolean;
	isAllowed: boolean;
}

export const appApi = {
	setBackground: (color: string): Promise<void> => command<void>("app_set_background", { color }, () => Promise.resolve()),
	setLanguage: (language: string): Promise<void> => command<void>("app_set_language", { language }, () => Promise.resolve()),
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