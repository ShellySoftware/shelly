import { BackupCopy, BackupState } from "@/interfaces/backup.interface";

const DAY_MS = 24 * 60 * 60_000;

const stamp = (time: number): string => `shelly-${new Date(time).toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-")}.shelly`;

export const backupStateMock = (): BackupState => ({
	schedule: {
		remote: { id: "r2-backups", name: "R2 backups", bucket: "shelly-home" },
		every: "day",
		keep: 7,
		includeVolumes: false,
		lastAt: Date.now() - 5 * 60 * 60_000,
		lastBytes: 34_600_000,
		lastError: null,
		nextAt: Date.now() + 19 * 60 * 60_000,
		isRunning: false
	},
	remotes: [
		{ id: "r2-backups", name: "R2 backups", bucket: "shelly-home" },
		{ id: "b2", name: "B2", bucket: "family-photos" }
	]
});

export const backupCopiesMock = (): BackupCopy[] => Array.from({ length: 5 }, (_, index) => {
	const createdAt = Date.now() - 5 * 60 * 60_000 - index * DAY_MS;
	return { name: stamp(createdAt), size: 34_600_000 - index * 410_000, createdAt };
});