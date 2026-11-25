import { Access, FoundServer, SavedServer } from "@/interfaces/access.interface";

export const accessMock = (): Access => ({
	id: "5f3c9a12e07b4d68a1c2b3d4e5f60718",
	name: "Дом",
	addresses: [
		{ kind: "local", address: "http://192.168.1.20:3100", network: "eth0" },
		{ kind: "name", address: "http://shelly.local:3100", network: null },
		{ kind: "vpn", address: "http://shelly.tail4f2c1.ts.net:3100", network: "Tailscale" },
		{ kind: "vpn", address: "http://100.101.12.7:3100", network: "tailscale0" }
	],
	vpn: "tailscale"
});

export const savedServersMock = (): SavedServer[] => [
	{ key: "a1b2c3d4e5f60718", id: "5f3c9a12e07b4d68a1c2b3d4e5f60718", name: "Дом", address: "http://192.168.1.20:3100", isCurrent: true, isSignedIn: true },
	{ key: "0918273645aabbcc", id: "7c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f", name: "Дача", address: "http://shelly-dacha.tail4f2c1.ts.net:3100", isCurrent: false, isSignedIn: true },
	{ key: "ffeeddccbbaa9988", id: null, name: null, address: "http://192.168.1.50:3100", isCurrent: false, isSignedIn: false }
];

export const foundServersMock = (): FoundServer[] => [
	{ id: "5f3c9a12e07b4d68a1c2b3d4e5f60718", name: "Дом", address: "http://192.168.1.20:3100", version: "0.9.0" },
	{ id: "0a1b2c3d4e5f60718293a4b5c6d7e8f9", name: "Ноутбук", address: "http://192.168.1.34:3100", version: "0.9.0" }
];