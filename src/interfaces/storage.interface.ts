import { Localized } from "@/interfaces/localized.interface";

export type PoolState = "online" | "degraded" | "faulted";
export type StorageMode = "zfs" | "plain";
export type DiskHealth = "healthy" | "warning" | "failing" | "unknown";
export type DiskState = "online" | "resilvering" | "replacing" | "faulted" | "offline";
export type VdevKind = "single" | "mirror" | "raidz1" | "raidz2" | "raidz3";
export type RemoteProvider = "r2" | "b2" | "s3" | "other";
export type SnapshotKind = "hourly" | "daily" | "weekly" | "manual";
export type PoolLayout = "single" | "mirror" | "raidz1" | "raidz2";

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
	state: DiskState;
	resilverPercent: number | null;
	temperatureCelsius: number | null;
	powerOnHours: number | null;
	reallocatedSectors: number | null;
	attributes: SmartAttribute[];
}

export interface Vdev {
	id: string;
	kind: VdevKind;
	disks: Disk[];
}

export interface Pool {
	name: string;
	state: PoolState;
	errors: number;
	usedBytes: number;
	totalBytes: number;
	isMirrored: boolean;
	lastScrubAt: number | null;
	scrubPercent: number | null;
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
	provider: RemoteProvider;
	bucket: string;
	location: string;
	usedBytes: number | null;
	objects: number | null;
	projects: Localized[];
	connectedAt: number;
}

export interface RemoteStorageForm {
	name: string;
	provider: RemoteProvider;
	location: string;
	bucket: string;
	accessKeyId: string;
	secretAccessKey: string;
}

export interface Space {
	usedBytes: number;
	totalBytes: number;
}

export interface StorageVolume {
	name: string;
	usedBytes: number;
	quotaBytes: number | null;
}

export interface Storage {
	mode: StorageMode;
	space: Space;
	pool: Pool | null;
	volumes: StorageVolume[];
	vdevs: Vdev[];
	freeDisks: Disk[];
	snapshots: Snapshot[];
	remotes: RemoteStorage[];
	canCreatePool: boolean;
}

export interface PoolForm {
	name: string;
	layout: PoolLayout;
	disks: string[];
}