import { Localized } from "@/interfaces/localized.interface";

export type ProjectIcon = "folder" | "camera" | "bot" | "music";
export type TaskKind = "snapshot" | "scrub" | "previews" | "cloud-copy";
export type TaskSchedule = "hourly" | "nightly" | "daily" | "monthly";
export type FileCategory = "photos" | "videos" | "documents" | "other";

export interface OverviewStats {
	usedBytes: number;
	totalBytes: number;
	pool: string;
	projectsRunning: number;
	projectsTotal: number;
	lastSnapshotAt: number;
	snapshotsToday: number;
	bootedAt: number;
	system: string;
}

export interface OverviewProject {
	id: string;
	icon: ProjectIcon;
	name: Localized;
	description: Localized;
	isRunning: boolean;
}

export interface OverviewTask {
	id: string;
	kind: TaskKind;
	schedule: TaskSchedule;
	keepsDays: number | null;
	isOk: boolean;
	lastRunAt: number;
}

export interface OverviewStorage {
	pool: string;
	usedBytes: number;
	totalBytes: number;
	diskCount: number;
	isMirrored: boolean;
	byCategory: Record<FileCategory, number>;
}

export interface OverviewFile {
	id: string;
	name: string;
	sizeBytes: number;
	category: FileCategory;
	modifiedAt: number;
}

export interface Overview {
	stats: OverviewStats;
	statsHistory: Record<"space" | "projects" | "snapshots" | "uptime", number[]>;
	projects: OverviewProject[];
	tasks: OverviewTask[];
	storage: OverviewStorage;
	cpuWeek: { day: number; percent: number }[];
	recentFiles: OverviewFile[];
}