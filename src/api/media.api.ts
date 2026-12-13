import { command, subscribe } from "@/api/tauri.api";

export const FILES_MEDIA_SOURCE = "shelly:files";

export type MediaAction = "play" | "pause" | "toggle" | "next" | "previous";

export interface PageMedia {
	title: string;
	subtitle: string | null;
	cover: string | null;
	isPlaying: boolean;
	position: number | null;
	duration: number | null;
}

export interface NowPlaying extends PageMedia {
	source: "shelly" | "system";
	project: string | null;
	app: string | null;
}

export interface MediaControl {
	project: string;
	action: MediaAction;
}

const PAGE_MEDIA_KEYS = ["title", "subtitle", "cover", "isPlaying", "position", "duration"] as const;

export const pageMediaOf = (raw: unknown): PageMedia | null => {
	if (!raw || typeof raw !== "object") return null;
	const value = raw as Record<(typeof PAGE_MEDIA_KEYS)[number], unknown>;
	if (typeof value.title !== "string" || !value.title.trim()) return null;
	const text = (item: unknown) => (typeof item === "string" && item.trim() ? item : null);
	const seconds = (item: unknown) => (typeof item === "number" && Number.isFinite(item) && item >= 0 ? item : null);
	return { title: value.title, subtitle: text(value.subtitle), cover: text(value.cover), isPlaying: value.isPlaying !== false, position: seconds(value.position), duration: seconds(value.duration) }
}

export const mediaApi = {
	now: (): Promise<NowPlaying | null> => command<NowPlaying | null>("media_now", {}, () => Promise.resolve(null)).catch(() => null),
	control: (action: MediaAction): void => void command<void>("media_control", { action }, () => Promise.resolve()).catch(() => undefined),
	setShelly: (owner: string, project: string, media: PageMedia | null): void => void command<void>("media_shelly", { owner, project, media }, () => Promise.resolve()).catch(() => undefined),
	onChanged: (handler: (playing: NowPlaying | null) => void): (() => void) => subscribe<NowPlaying | null>("media:changed", handler),
	onLevel: (handler: (level: number) => void): (() => void) => subscribe<number>("media:level", handler),
	onControl: (handler: (control: MediaControl) => void): (() => void) => subscribe<MediaControl>("media:control", handler)
}