import { BluetoothDevice, Devices, FoundDevice } from "@/interfaces/devices.interface";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const FOUND: FoundDevice[] = [
	{ address: "D4:3A:2C:19:7E:51", model: "Mi Smart Band 8", kind: "other", signal: -58 },
	{ address: "A4:C1:38:5B:90:0C", model: "LED Strip", kind: "light", signal: -71 },
	{ address: "5C:F3:70:8A:11:D2", model: "", kind: "other", signal: -88 }
];

export const devicesMock = (now = Date.now()): Devices => ({
	adapter: { name: "hci0", model: "Intel AX200 Bluetooth", address: "8C:1D:96:4F:20:A7", isPowered: true },
	devices: [
		{
			address: "F8:5C:7D:42:9B:10",
			name: "speaker",
			model: "JBL Flip 6",
			kind: "audio",
			state: "connected",
			batteryPercent: 80,
			signal: -47,
			lastSeenAt: now,
			projects: [{ en: "Music", ru: "Музыка" }]
		},
		{
			address: "A4:C1:38:0E:6D:F3",
			name: "thermometer",
			model: "LYWSD03MMC",
			kind: "sensor",
			state: "nearby",
			batteryPercent: 64,
			signal: -69,
			lastSeenAt: now - 2 * MINUTE,
			projects: []
		},
		{
			address: "C0:28:8D:71:33:5E",
			name: "lamp",
			model: "Yeelight Bedside",
			kind: "light",
			state: "away",
			batteryPercent: null,
			signal: null,
			lastSeenAt: now - 3 * DAY,
			projects: []
		}
	]
});

export const devicesScanMock = (): FoundDevice[] => FOUND;

export const devicePairMock = (address: string, name: string, now = Date.now()): BluetoothDevice => {
	const found = FOUND.find(device => device.address === address);
	if (!found || found.signal < -85) throw { status: 409, code: "device-unreachable", details: {} };
	return { address, name, model: found.model, kind: found.kind, state: "connected", batteryPercent: null, signal: found.signal, lastSeenAt: now, projects: [] }
}