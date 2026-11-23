import { Localized } from "@/interfaces/localized.interface";
import { VdevKind } from "@/interfaces/storage.interface";

export type ProjectIcon = "folder" | "camera" | "bot" | "music" | "globe";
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
	logo: string | null;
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
	groupCount: number;
	layout: VdevKind;
	isDegraded: boolean;
	byCategory: Record<FileCategory, number>;
}

export interface OverviewRemote {
	name: string;
	usedBytes: number;
	objects: number;
}

export interface OverviewMemory {
	usedBytes: number;
	totalBytes: number;
	week: { day: number; percent: number }[];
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
	remotes: OverviewRemote[];
	cpuWeek: { day: number; percent: number }[];
	memory: OverviewMemory;
	recentFiles: OverviewFile[];
}