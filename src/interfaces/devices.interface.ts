import { Localized } from "@/interfaces/localized.interface";

export type DeviceKind = "audio" | "sensor" | "light" | "other";
export type DeviceState = "connected" | "nearby" | "away";

export interface BluetoothAdapter {
	name: string;
	model: string;
	address: string;
	isPowered: boolean;
}

export interface BluetoothDevice {
	address: string;
	name: string;
	model: string;
	kind: DeviceKind;
	state: DeviceState;
	batteryPercent: number | null;
	signal: number | null;
	lastSeenAt: number;
	projects: Localized[];
}

export interface FoundDevice {
	address: string;
	model: string;
	kind: DeviceKind;
	signal: number;
}

export interface Devices {
	adapter: BluetoothAdapter | null;
	devices: BluetoothDevice[];
}