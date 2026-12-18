import { Disk, DiskState, RemoteStorage, RemoteStorageForm, Snapshot, Storage, Vdev } from "@/interfaces/storage.interface";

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

const disk = (
	id: string, model: string, device: string, serial: string, temperatureCelsius: number, powerOnHours: number, state: DiskState = "online",
	resilverPercent: number | null = null
): Disk => ({
	id,
	model,
	sizeBytes: 4 * TERABYTE,
	device,
	serial,
	health: "healthy",
	state,
	resilverPercent,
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

const SDA = () => disk("sda", "WD Red Plus 4 TB", "/dev/sda", "WX12…8F3", 34, 8412);
const SDB = () => disk("sdb", "Seagate IronWolf 4 TB", "/dev/sdb", "ZW60…1KD", 31, 12);

const LAYOUTS: Record<string, Vdev[]> = {
	single: [{ id: "disk-0", kind: "single", disks: [SDA()] }],
	mirror: [{ id: "mirror-0", kind: "mirror", disks: [SDA(), SDB()] }],
	mirrors: [
		{ id: "mirror-0", kind: "mirror", disks: [SDA(), SDB()] },
		{
			id: "mirror-1",
			kind: "mirror",
			disks: [disk("sdc", "WD Red Plus 4 TB", "/dev/sdc", "WX12…9A1", 36, 8401), disk("sdd", "Toshiba N300 4 TB", "/dev/sdd", "71B0…K2F", 33, 4, "resilvering", 42)]
		}
	],
	raidz: [{
		id: "raidz1-0",
		kind: "raidz1",
		disks: [SDA(), SDB(), disk("sdc", "WD Red Plus 4 TB", "/dev/sdc", "WX12…9A1", 36, 8401), disk("sdd", "Toshiba N300 4 TB", "/dev/sdd", "71B0…K2F", 0, 2204, "faulted")]
	}]
}

export const snapshotMock = (now = Date.now()): Snapshot => {
	const date = new Date(now);
	return { name: `tank@manual-${day(now)}-${pad(date.getHours())}:${pad(date.getMinutes())}`, kind: "manual", keepsDays: null, createdAt: now }
}

export const storageMock = (now = Date.now()): Storage => {
	const lastHour = now - (now % HOUR);
	const layout = (window as { __shellyMockPool?: string }).__shellyMockPool ?? "single";
	const vdevs = LAYOUTS[layout] ?? LAYOUTS.single;
	const remotes: RemoteStorage[] = [
		{
			id: "archive",
			name: "archive",
			provider: "r2",
			bucket: "shelly-archive",
			location: "9f3c…a1e2",
			usedBytes: 182 * GIGABYTE,
			objects: 48210,
			projects: [{ en: "Home storage", ru: "Домашнее хранение" }],
			connectedAt: now - 40 * DAY
		}
	];
	if (layout === "plain" || layout === "fresh") {
		const isFresh = layout === "fresh";
		const freeDisks = isFresh ? [SDA(), SDB(), disk("sdc", "WD Red Plus 4 TB", "/dev/sdc", "WX12…9A1", 36, 8401)] : [];
		const volumes = isFresh ? [{ name: "tank/files", usedBytes: 41 * GIGABYTE, quotaBytes: null }, { name: "tank/photos", usedBytes: 212 * GIGABYTE, quotaBytes: null }] : []
		return { mode: "plain", space: { usedBytes: 588 * GIGABYTE, totalBytes: 1000 * GIGABYTE }, pool: null, volumes, vdevs: [], freeDisks, snapshots: [], remotes, canCreatePool: isFresh }
	}
	return {
		mode: "zfs",
		space: { usedBytes: 2.58 * TERABYTE, totalBytes: 4 * TERABYTE },
		volumes: [
			{ name: "tank/files", usedBytes: 1.9 * TERABYTE, quotaBytes: null },
			{ name: "tank/photos", usedBytes: 520 * GIGABYTE, quotaBytes: 800 * GIGABYTE },
			{ name: "tank/music", usedBytes: 160 * GIGABYTE, quotaBytes: null },
			{ name: "tank/apps", usedBytes: 4 * GIGABYTE, quotaBytes: 50 * GIGABYTE }
		],
		pool: {
			name: "tank",
			state: vdevs.some(vdev => vdev.disks.some(item => item.state === "faulted" || item.state === "offline")) ? "degraded" : "online",
			errors: 0,
			usedBytes: 2.58 * TERABYTE,
			totalBytes: 4 * TERABYTE * (layout === "mirrors" ? 2 : layout === "raidz" ? 3 : 1),
			isMirrored: vdevs.every(vdev => vdev.kind !== "single"),
			lastScrubAt: now - 3 * DAY,
			scrubPercent: null
		},
		vdevs,
		freeDisks: [layout === "single" ? SDB() : disk("sde", "Seagate IronWolf 4 TB", "/dev/sde", "ZW61…7QP", 30, 2)],
		snapshots: [
			{ name: `tank@auto-${hour(lastHour)}`, kind: "hourly", keepsDays: 2, createdAt: lastHour },
			{ name: `tank@auto-${hour(lastHour - HOUR)}`, kind: "hourly", keepsDays: 2, createdAt: lastHour - HOUR },
			{ name: `tank@daily-${day(now)}`, kind: "daily", keepsDays: 30, createdAt: now - (now % DAY) },
			{ name: `tank@weekly-${day(now - 5 * DAY)}`, kind: "weekly", keepsDays: 90, createdAt: now - 5 * DAY }
		],
		remotes,
		canCreatePool: false
	}
}

export const remoteStorageMock = (form: RemoteStorageForm, now = Date.now()): RemoteStorage => {
	if (form.bucket.includes("fail")) throw { status: 0, code: "remote-denied", details: {} }
	return {
		id: form.name.trim().toLowerCase().replace(/\s+/g, "-"),
		name: form.name.trim(),
		provider: form.provider,
		bucket: form.bucket.trim(),
		location: form.provider === "r2" ? `${form.location.trim().slice(0, 4)}…${form.location.trim().slice(-4)}` : form.location.trim().replace(/^https?:\/\//, ""),
		usedBytes: null,
		objects: null,
		projects: [],
		connectedAt: now
	}
}