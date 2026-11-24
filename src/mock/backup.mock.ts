import { BackupCopy, BackupState } from "@/interfaces/backup.interface";

const DAY_MS = 24 * 60 * 60_000;

const stamp = (time: number): string => `shelly-${new Date(time).toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-")}.shelly`;

export const backupStateMock = (): BackupState => ({
	schedule: {
		remote: { id: "r2-backups", name: "R2 backups", bucket: "shelly-home" },
		every: "day",
		keep: 7,
		volumes: ["tank/photos", "tank/videos"],
		lastAt: Date.now() - 5 * 60 * 60_000,
		lastBytes: 34_600_000,
		lastError: null,
		nextAt: Date.now() + 19 * 60 * 60_000,
		isRunning: false,
		volumeCopy: {
			lastAt: Date.now() - 29 * 60 * 60_000,
			lastError: null,
			nextAt: Date.now() + 60 * 60_000,
			isRunning: true,
			isPartial: true,
			progress: { phase: "uploading", doneFiles: 412, totalFiles: 1380, doneBytes: 342_000_000_000, totalBytes: 1_210_000_000_000 },
			missing: [],
			stored: { "tank/photos": { files: 9_410, bytes: 48_200_000_000 }, "tank/videos": { files: 412, bytes: 342_000_000_000 } }
		}
	},
	remotes: [
		{ id: "r2-backups", name: "R2 backups", bucket: "shelly-home" },
		{ id: "b2", name: "B2", bucket: "family-photos" }
	],
	volumes: [
		{ name: "tank/photos", usedBytes: 48_200_000_000 },
		{ name: "tank/private", usedBytes: 1_300_000_000 },
		{ name: "tank/videos", usedBytes: 1_210_000_000_000 }
	]
});

export const backupCopiesMock = (): BackupCopy[] => Array.from({ length: 5 }, (_, index) => {
	const createdAt = Date.now() - 5 * 60 * 60_000 - index * DAY_MS;
	return { name: stamp(createdAt), size: 34_600_000 - index * 410_000, createdAt };
});