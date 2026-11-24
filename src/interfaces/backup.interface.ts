export type BackupEvery = "day" | "week";

export interface BackupSave {
	password: string;
	code: string;
	archivePassword: string;
	includeVolumes: boolean;
}

export interface BackupScheduleForm {
	password: string;
	code: string;
	archivePassword: string;
	remoteId: string;
	every: BackupEvery;
	keep: number;
	volumes: string[];
}

export interface BackupRemote {
	id: string;
	name: string;
	bucket: string;
}

export type BackupVolumePhase = "scanning" | "uploading" | "restoring";

export interface BackupVolumeProgress {
	phase: BackupVolumePhase;
	doneFiles: number;
	totalFiles: number;
	doneBytes: number;
	totalBytes: number;
}

export interface BackupVolumeCopy {
	lastAt: number | null;
	lastError: string | null;
	nextAt: number;
	isRunning: boolean;
	isPartial: boolean;
	progress: BackupVolumeProgress | null;
	missing: string[];
	stored: Record<string, { files: number; bytes: number }>;
}

export interface BackupSchedule {
	remote: BackupRemote | null;
	every: BackupEvery;
	keep: number;
	volumes: string[];
	lastAt: number | null;
	lastBytes: number | null;
	lastError: string | null;
	nextAt: number;
	isRunning: boolean;
	volumeCopy: BackupVolumeCopy;
}

export interface BackupVolume {
	name: string;
	usedBytes: number;
}

export interface BackupState {
	schedule: BackupSchedule | null;
	remotes: BackupRemote[];
	volumes: BackupVolume[];
}

export interface BackupCopy {
	name: string;
	size: number;
	createdAt: number;
}