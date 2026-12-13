import { AppUpdates, CoreUpdates } from "@/interfaces/updates.interface";

const isQuiet = (): boolean => typeof window !== "undefined" && "__previewNoUpdates" in window;

export const appUpdatesMock = (): AppUpdates => ({
	current: "0.0.1",
	isConfigured: true,
	available: isQuiet() ? null : { version: "0.0.2", notes: [{ en: "Faster file previews and a fixed upload stall.", ru: "Быстрее превью файлов и исправлено зависание загрузки." }], isCritical: false, requiresCore: null },
	appRequiresCore: null,
	serverRequiresApp: null
});

export const coreUpdatesMock = (): CoreUpdates => ({
	current: "0.1.0",
	channel: "stable",
	available: isQuiet() ? null : { version: "0.1.1", notes: [{ en: "Closes a hole in public site links.", ru: "Закрыта дыра в ссылках публичных сайтов." }], isCritical: true, requiresApp: null },
	state: "idle",
	error: null,
	checkedAt: Date.now() - 20 * 60 * 1000,
	canInstall: true,
	last: null
});