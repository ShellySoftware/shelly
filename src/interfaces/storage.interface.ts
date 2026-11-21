import { Localized } from "@/interfaces/localized.interface";

export type PoolState = "online" | "degraded" | "faulted";
export type DiskHealth = "healthy" | "warning" | "failing";
export type SnapshotKind = "hourly" | "daily" | "weekly" | "manual";

export interface SmartAttribute {
	id: number;
	name: string;
	value: string;
	isBad: boolean;
}

export interface Disk {
	id: string;
	model: string;
	sizeBytes: number;
	device: string;
	serial: string;
	health: DiskHealth;
	temperatureCelsius: number;
	powerOnHours: number;
	reallocatedSectors: number;
	attributes: SmartAttribute[];
}

export interface Pool {
	name: string;
	state: PoolState;
	errors: number;
	usedBytes: number;
	totalBytes: number;
	isMirrored: boolean;
	lastScrubAt: number;
}

export interface Snapshot {
	name: string;
	kind: SnapshotKind;
	keepsDays: number | null;
	createdAt: number;
}

export interface RemoteStorage {
	id: string;
	name: string;
	provider: "r2";
	bucket: string;
	account: string;
	usedBytes: number;
	objects: number;
	projects: Localized[];
	connectedAt: number;
}

export interface RemoteStorageForm {
	name: string;
	account: string;
	bucket: string;
	accessKeyId: string;
	secretAccessKey: string;
}

export interface Storage {
	pool: Pool;
	disks: Disk[];
	freeDisks: Disk[];
	snapshots: Snapshot[];
	remotes: RemoteStorage[];
}