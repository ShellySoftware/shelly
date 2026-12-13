import { Localized } from "@/interfaces/localized.interface";

export interface AppUpdate {
	version: string;
	notes: Localized[];
	isCritical: boolean;
	requiresCore: string | null;
}

export interface AppUpdates {
	current: string;
	isConfigured: boolean;
	available: AppUpdate | null;
	appRequiresCore: string | null;
	serverRequiresApp: string | null;
}

export type UpdateChannel = "stable" | "alpha" | "snapshot";

export type CoreUpdateState = "idle" | "checking" | "downloading" | "installing" | "failed";

export interface CoreUpdate {
	version: string;
	notes: Localized[];
	isCritical: boolean;
	requiresApp: string | null;
}

export interface CoreUpdates {
	current: string;
	channel?: UpdateChannel;
	available: CoreUpdate | null;
	state: CoreUpdateState;
	error: string | null;
	checkedAt: number | null;
	canInstall: boolean;
	last: { from: string; to: string; result: "updated" | "rolled-back" | "broken" | "failed"; at: number } | null;
}

export interface AppUpdateProgress {
	downloaded: number;
	total: number | null;
}