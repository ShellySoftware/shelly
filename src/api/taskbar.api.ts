import { command, subscribe } from "@/api/tauri.api";

export type TaskbarPlatform = "windows" | "macos" | "kde" | "x11" | "gnome" | "other" | "web";

export interface TaskbarState {
	platform: TaskbarPlatform;
	isSupported: boolean;
	isEnabled: boolean;
}

export interface DockWindow {
	id: string;
	title: string;
	isMinimized: boolean;
	isActive: boolean;
}

export interface DockApp {
	id: string;
	name: string;
	icon: string | null;
	windows: DockWindow[];
	isPinned: boolean;
	isActive: boolean;
}

export type DockAppAction = "new" | "pin" | "unpin" | "close";
export type DockWindowAction = "activate" | "close";
export type DockShellyAction = "open" | "restore";
export type PopupKind = "preview" | "menu" | "shelly";

export interface PopupRequest {
	kind: PopupKind;
	id: string | null;
	anchorX: number;
	anchorWidth: number;
	width: number;
	height: number;
}

export interface PopupContent {
	kind: PopupKind;
	app: DockApp | null;
}

export interface PopupThumb {
	windowId: string;
	x: number;
	y: number;
	width: number;
	height: number;
}

const UNSUPPORTED: TaskbarState = { platform: "web", isSupported: false, isEnabled: false };

export const taskbarApi = {
	state: (): Promise<TaskbarState> => command<TaskbarState>("taskbar_state", {}, () => Promise.resolve(UNSUPPORTED)),
	set: (isEnabled: boolean): Promise<TaskbarState> => command<TaskbarState>("taskbar_set", { isEnabled }, () => Promise.resolve(UNSUPPORTED)),
	openShelly: (): Promise<void> => command<void>("taskbar_open_shelly", {}, () => Promise.resolve()),
	apps: (): Promise<DockApp[]> => command<DockApp[]>("taskbar_apps", {}, () => Promise.resolve([])),
	activate: (id: string): Promise<boolean> => command<boolean>("taskbar_app_activate", { id }, () => Promise.resolve(false)),
	launch: (id: string): Promise<boolean> => command<boolean>("taskbar_app_launch", { id }, () => Promise.resolve(false)),
	appAction: (id: string, action: DockAppAction): Promise<boolean> => command<boolean>("taskbar_app_action", { id, action }, () => Promise.resolve(false)),
	windowAction: (id: string, action: DockWindowAction): Promise<boolean> => command<boolean>("taskbar_window_action", { id, action }, () => Promise.resolve(false)),
	shellyAction: (action: DockShellyAction): Promise<boolean> => command<boolean>("taskbar_shelly_action", { action }, () => Promise.resolve(false)),
	openPopup: (popup: PopupRequest): Promise<void> => command<void>("taskbar_popup_open", { ...popup }, () => Promise.resolve()),
	popupReady: (thumbs: PopupThumb[]): Promise<void> => command<void>("taskbar_popup_ready", { thumbs }, () => Promise.resolve()),
	closePopup: (): Promise<void> => command<void>("taskbar_popup_close", {}, () => Promise.resolve()),
	onPopup: (handler: (content: PopupContent) => void): (() => void) => subscribe<PopupContent>("taskbar:popup", handler),
	onPopupClosed: (handler: () => void): (() => void) => subscribe<null>("taskbar:popup-closed", () => handler()),
	onApps: (handler: (apps: DockApp[]) => void): (() => void) => subscribe<DockApp[]>("taskbar:apps", handler),
	onChanged: (handler: (state: TaskbarState) => void): (() => void) => subscribe<TaskbarState>("taskbar:changed", handler)
}