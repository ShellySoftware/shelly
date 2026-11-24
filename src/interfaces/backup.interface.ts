export type BackupEvery = "day" | "week";

export interface BackupSave {
	password: string;
	code: string;
	archivePassword: string;
	includeVolumes: boolean;
}

export interface BackupScheduleForm extends BackupSave {
	remoteId: string;
	every: BackupEvery;
	keep: number;
}

export interface BackupRemote {
	id: string;
	name: string;
	bucket: string;
}

export interface BackupSchedule {
	remote: BackupRemote | null;
	every: BackupEvery;
	keep: number;
	includeVolumes: boolean;
	lastAt: number | null;
	lastBytes: number | null;
	lastError: string | null;
	nextAt: number;
	isRunning: boolean;
}

export interface BackupState {
	schedule: BackupSchedule | null;
	remotes: BackupRemote[];
}

export interface BackupCopy {
	name: string;
	size: number;
	createdAt: number;
}