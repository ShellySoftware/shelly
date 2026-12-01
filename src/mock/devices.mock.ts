import { Device, DeviceOperation, FoundDevice, Playback } from "@/interfaces/devices.interface";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const FOUND: FoundDevice[] = [
	{ key: "cast:7f3a", protocol: "cast", kind: "tv", title: "Гостиная", model: "Chromecast with Google TV", manufacturer: "Google Cast", host: "192.168.0.31", addedAs: "tv" },
	{ key: "dlna:uuid:lg-55", protocol: "dlna", kind: "tv", title: "[LG] webOS TV OLED55", model: "OLED55C3", manufacturer: "LG Electronics", host: "192.168.0.44", addedAs: null },
	{ key: "cast:91bc", protocol: "cast", kind: "speaker", title: "Кухня", model: "Google Nest Mini", manufacturer: "Google Cast", host: "192.168.0.52", addedAs: null }
];

export const devicesMock = (now = Date.now()): Device[] => [
	{
		name: "tv",
		protocol: "cast",
		kind: "tv",
		title: "Гостиная",
		model: "Chromecast with Google TV",
		manufacturer: "Google Cast",
		host: "192.168.0.31",
		isOnline: true,
		lastSeenAt: now,
		addedAt: now - 12 * DAY,
		projects: [{ en: "Cinema", ru: "Кинотеатр" }]
	},
	{
		name: "bedroom",
		protocol: "dlna",
		kind: "tv",
		title: "Samsung Q60 Series",
		model: "QE50Q60B",
		manufacturer: "Samsung Electronics",
		host: "192.168.0.47",
		isOnline: false,
		lastSeenAt: now - 3 * DAY,
		addedAt: now - 30 * DAY,
		projects: []
	}
];

export const devicesScanMock = (): FoundDevice[] => FOUND;

export const deviceAddMock = (key: string, name: string, now = Date.now()): Device => {
	const found = FOUND.find(device => device.key === key);
	if (!found) throw { status: 404, code: "device-not-found", details: {} }
	return { ...found, name, isOnline: true, lastSeenAt: now, addedAt: now, projects: [] }
}

export const deviceCheckMock = (name: string): Playback => (name === "tv"
	? { state: "playing", title: "Дюна: Часть вторая", position: 3725, duration: 9960, volume: 0.35 }
	: { state: "idle", title: null, position: null, duration: null, volume: 0.2 });

const playbacks = new Map<string, { playback: Playback; at: number }>();

const playbackOf = (name: string): Playback => {
	const known = playbacks.get(name) ?? { playback: deviceCheckMock(name), at: Date.now() }
	const { playback, at } = known;
	if (playback.state !== "playing" || playback.position === null) return playback;
	const position = Math.min(playback.duration ?? Number.POSITIVE_INFINITY, playback.position + (Date.now() - at) / 1000);
	return { ...playback, position }
}

export const deviceControlMock = (name: string, operation: DeviceOperation, body: Record<string, unknown> = {}): Playback => {
	const current = playbackOf(name);
	const next: Playback = operation === "play"
		? { state: "playing", title: String(body.title ?? body.path ?? "Видео"), position: 0, duration: 5400, volume: current.volume ?? 0.3 }
		: operation === "pause" ? { ...current, state: "paused" }
		: operation === "resume" ? { ...current, state: "playing" }
		: operation === "stop" ? { state: "idle", title: null, position: null, duration: null, volume: current.volume }
		: operation === "seek" ? { ...current, position: Number(body.seconds) }
		: operation === "volume" ? { ...current, volume: Number(body.level) }
		: current;
	playbacks.set(name, { playback: next, at: Date.now() });
	return next;
}