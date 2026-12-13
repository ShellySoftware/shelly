import { request } from "@/api/http.api";
import { mocked, previewOr } from "@/api/mock.api";
import { command, subscribe } from "@/api/tauri.api";
import { AppUpdateProgress, AppUpdates, CoreUpdates, UpdateChannel } from "@/interfaces/updates.interface";
import { appUpdatesMock, coreUpdatesMock } from "@/mock/updates.mock";

export const updatesApi = {
	app: (serverVersion: string | null): Promise<AppUpdates> => command<AppUpdates>("app_updates_check", { serverVersion }, () => mocked(appUpdatesMock, 600)),
	installApp: (version: string): Promise<void> => command<void>("app_update_install", { version }, () => mocked(() => undefined, 3000)),
	onAppProgress: (handler: (progress: AppUpdateProgress | null) => void) => subscribe<AppUpdateProgress | null>("app-update:progress", handler),
	core: (): Promise<CoreUpdates> => previewOr(() => request<CoreUpdates>("GET", "/updates"), () => coreUpdatesMock()),
	checkCore: (): Promise<CoreUpdates> => previewOr(() => request<CoreUpdates>("POST", "/updates/check"), () => coreUpdatesMock(), 1200),
	setChannel: (channel: UpdateChannel): Promise<CoreUpdates> => previewOr(() => request<CoreUpdates>("POST", "/updates/channel", { channel }), () => ({ ...coreUpdatesMock(), channel }), 800),
	installCore: (): Promise<CoreUpdates> => previewOr(() => request<CoreUpdates>("POST", "/updates/install"), () => ({ ...coreUpdatesMock(), state: "downloading" }), 600)
}