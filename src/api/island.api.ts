import { command, subscribe } from "@/api/tauri.api";

export interface IslandState {
	isEnabled: boolean;
	isSupported: boolean;
	isTaskbar: boolean;
}

export interface IslandDock {
	edge: "screen" | "menubar" | "bottom" | "top" | "left" | "right";
	side: "start" | "end" | "center";
	bar: number;
	isLight: boolean;
	isHidden: boolean;
}

export interface IslandNotice {
	kind: "snapshot" | "disk" | "project" | "sign-in" | "update";
	isAlert: boolean;
	title: string;
	text: string;
}

export interface IslandArea {
	x: number;
	y: number;
	width: number;
	height: number;
}

export const islandApi = {
	state: (): Promise<IslandState | null> => command<IslandState | null>("island_state", {}, () => Promise.resolve(null)).catch(() => null),
	set: (isEnabled: boolean): Promise<IslandState> => command<IslandState>("island_set", { isEnabled }),
	hit: (area: IslandArea | null): Promise<void> => command<void>("island_hit", { area }, () => Promise.resolve()).catch(() => undefined),
	open: (path?: string): Promise<void> => command<void>("island_open", { path: path ?? null }, () => Promise.resolve()).catch(() => undefined),
	onChanged: (handler: (state: IslandState) => void): (() => void) => subscribe<IslandState>("island:changed", handler),
	dock: (): Promise<IslandDock | null> => command<IslandDock>("island_dock", {}, () => Promise.resolve({ edge: "screen", side: "center", bar: 0, isLight: false, isHidden: false } as IslandDock)).catch(() => null),
	painted: (): void => void command<void>("island_painted", {}, () => Promise.resolve()).catch(() => undefined),
	title: (title: string | null): void => void command<void>("island_title", { title }, () => Promise.resolve()).catch(() => undefined),
	onDock: (handler: (dock: IslandDock) => void): (() => void) => subscribe<IslandDock>("island:dock", handler),
	onNotice: (handler: (notices: IslandNotice[]) => void): (() => void) => subscribe<IslandNotice[]>("island:notice", handler),
	onHover: (handler: (isInside: boolean) => void): (() => void) => subscribe<boolean>("island:hover", handler),
	onNavigate: (handler: (path: string) => void): (() => void) => subscribe<string>("app:navigate", handler)
}