import { Localized } from "@/interfaces/localized.interface";

export type DeviceProtocol = "dlna" | "cast";
export type DeviceKind = "tv" | "speaker" | "other";
export type PlaybackState = "playing" | "paused" | "buffering" | "stopped" | "idle";
export type DeviceOperation = "status" | "play" | "pause" | "resume" | "stop" | "seek" | "volume";

export interface Device {
	name: string;
	protocol: DeviceProtocol;
	kind: DeviceKind;
	title: string;
	model: string;
	manufacturer: string;
	host: string;
	isOnline: boolean;
	lastSeenAt: number | null;
	addedAt: number;
	projects: Localized[];
}

export interface FoundDevice {
	key: string;
	protocol: DeviceProtocol;
	kind: DeviceKind;
	title: string;
	model: string;
	manufacturer: string;
	host: string;
	addedAs: string | null;
}

export interface Playback {
	state: PlaybackState;
	title: string | null;
	position: number | null;
	duration: number | null;
	volume: number | null;
}