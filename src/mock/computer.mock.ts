import { Computer, ComputerPart } from "@/interfaces/computer.interface";

const GIGABYTE = 1024 ** 3;

const wave = (seconds: number, period: number, low: number, high: number): number => low + (high - low) * (0.5 + 0.5 * Math.sin((seconds / period) * Math.PI * 2));

export const computerMock = (parts: ComputerPart[], now = Date.now()): Computer => {
	const seconds = now / 1000;
	const cores = Array.from({ length: 8 }, (_, index) => Math.round(wave(seconds + index * 3, 7 + index, 4, 70)));
	const full: Computer = {
		system: { name: "STUDIO-PC", os: "Windows 11 Pro", uptime: 3 * 86_400 + 4 * 3600 },
		cpu: { usage: Math.round(cores.reduce((sum, value) => sum + value, 0) / cores.length), cores, frequency: 4400, brand: "AMD Ryzen 7 7800X3D 8-Core Processor" },
		memory: { total: 32 * GIGABYTE, used: Math.round(wave(seconds, 40, 11, 19) * GIGABYTE), swapTotal: 8 * GIGABYTE, swapUsed: 0 },
		disks: [
			{ name: "System", mount: "C:\\", total: 1000 * GIGABYTE, free: 382 * GIGABYTE, isRemovable: false },
			{ name: "Games", mount: "D:\\", total: 2000 * GIGABYTE, free: 640 * GIGABYTE, isRemovable: false }
		],
		network: { received: Math.round(wave(seconds, 5, 20_000, 2_400_000)), sent: Math.round(wave(seconds, 9, 4_000, 180_000)) },
		battery: { level: 76, isCharging: false, secondsLeft: 3 * 3600 + 20 * 60 },
		media: {
			playing: { title: "Night Drive", subtitle: "Neon Coast", app: "Spotify", cover: null, isPlaying: true, position: Math.round(seconds % 214), duration: 214 },
			volume: { level: 58, isMuted: false }
		}
	}
	return Object.fromEntries(parts.map(part => [part, full[part]])) as Computer;
}