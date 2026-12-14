export const COMPUTER_PARTS = ["system", "cpu", "memory", "disks", "network", "battery", "media"] as const;

export type ComputerPart = typeof COMPUTER_PARTS[number];

export interface ComputerDisk {
	name: string;
	mount: string;
	total: number;
	free: number;
	isRemovable: boolean;
}

export interface Computer {
	system?: { name: string | null; os: string | null; uptime: number | null }
	cpu?: { usage: number; cores: number[]; frequency: number; brand: string }
	memory?: { total: number; used: number; swapTotal: number; swapUsed: number }
	disks?: ComputerDisk[];
	network?: { received: number; sent: number }
	battery?: { level: number; isCharging: boolean; secondsLeft: number | null } | null;
	media?: {
		playing: { title: string; subtitle: string | null; app: string | null; cover: string | null; isPlaying: boolean; position: number | null; duration: number | null } | null;
		volume: { level: number; isMuted: boolean } | null;
	}
}