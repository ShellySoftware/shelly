import { Disk, RemoteStorage, RemoteStorageForm, Snapshot, Storage } from "@/interfaces/storage.interface";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const TERABYTE = 1000 ** 4;
const GIGABYTE = 1000 ** 3;

const pad = (value: number): string => String(value).padStart(2, "0");
const day = (time: number): string => {
	const date = new Date(time);
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
const hour = (time: number): string => `${day(time)}-${pad(new Date(time).getHours())}:00`;

const disk = (id: string, model: string, device: string, serial: string, temperatureCelsius: number, powerOnHours: number): Disk => ({
	id,
	model,
	sizeBytes: 4 * TERABYTE,
	device,
	serial,
	health: "healthy",
	temperatureCelsius,
	powerOnHours,
	reallocatedSectors: 0,
	attributes: [
		{ id: 5, name: "Reallocated_Sector_Ct", value: "0", isBad: false },
		{ id: 9, name: "Power_On_Hours", value: String(powerOnHours), isBad: false },
		{ id: 12, name: "Power_Cycle_Count", value: "41", isBad: false },
		{ id: 194, name: "Temperature_Celsius", value: String(temperatureCelsius), isBad: false },
		{ id: 197, name: "Current_Pending_Sector", value: "0", isBad: false },
		{ id: 198, name: "Offline_Uncorrectable", value: "0", isBad: false },
		{ id: 199, name: "UDMA_CRC_Error_Count", value: "0", isBad: false }
	]
});

export const snapshotMock = (now = Date.now()): Snapshot => {
	const date = new Date(now);
	return { name: `tank@manual-${day(now)}-${pad(date.getHours())}:${pad(date.getMinutes())}`, kind: "manual", keepsDays: null, createdAt: now }
}

export const storageMock = (now = Date.now()): Storage => {
	const lastHour = now - (now % HOUR);
	return {
		pool: { name: "tank", state: "online", errors: 0, usedBytes: 2.58 * TERABYTE, totalBytes: 4 * TERABYTE, isMirrored: false, lastScrubAt: now - 3 * DAY },
		disks: [disk("sda", "WD Red Plus 4 TB", "/dev/sda", "WX12…8F3", 34, 8412)],
		freeDisks: [disk("sdb", "Seagate IronWolf 4 TB", "/dev/sdb", "ZW60…1KD", 31, 12)],
		snapshots: [
			{ name: `tank@auto-${hour(lastHour)}`, kind: "hourly", keepsDays: 2, createdAt: lastHour },
			{ name: `tank@auto-${hour(lastHour - HOUR)}`, kind: "hourly", keepsDays: 2, createdAt: lastHour - HOUR },
			{ name: `tank@daily-${day(now)}`, kind: "daily", keepsDays: 30, createdAt: now - (now % DAY) },
			{ name: `tank@weekly-${day(now - 5 * DAY)}`, kind: "weekly", keepsDays: 90, createdAt: now - 5 * DAY }
		],
		remotes: [
			{
				id: "archive",
				name: "archive",
				provider: "r2",
				bucket: "shelly-archive",
				account: "9f3c…a1e2",
				usedBytes: 182 * GIGABYTE,
				objects: 48210,
				projects: [{ en: "Home storage", ru: "Домашнее хранение" }],
				connectedAt: now - 40 * DAY
			}
		]
	}
}

export const remoteStorageMock = (form: RemoteStorageForm, now = Date.now()): RemoteStorage => {
	if (form.bucket.includes("fail")) throw { status: 0, code: "remote-denied", details: {} };
	return {
		id: form.name.trim().toLowerCase().replace(/\s+/g, "-"),
		name: form.name.trim(),
		provider: "r2",
		bucket: form.bucket.trim(),
		account: `${form.account.trim().slice(0, 4)}…${form.account.trim().slice(-4)}`,
		usedBytes: 0,
		objects: 0,
		projects: [],
		connectedAt: now
	}
}