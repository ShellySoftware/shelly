import { Localized } from "@/interfaces/localized.interface";
import { VdevKind } from "@/interfaces/storage.interface";

export type ProjectIcon = "folder" | "camera" | "bot" | "music" | "globe";
export type FileCategory = "photos" | "videos" | "documents" | "other";

export interface OverviewStats {
	usedBytes: number;
	totalBytes: number;
	pool: string;
	projectsRunning: number;
	projectsFailing: number;
	projectsTotal: number;
	lastSnapshotAt: number | null;
	snapshotsToday: number | null;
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
	isFailing: boolean;
}

export interface OverviewTask {
	id: string;
	name: string;
	project: Localized;
	schedule: Localized;
	isOk: boolean | null;
	lastRunAt: number | null;
}

export interface OverviewStorage {
	pool: string;
	usedBytes: number;
	totalBytes: number;
	diskCount: number | null;
	groupCount: number | null;
	layout: VdevKind | null;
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
	volume: string;
	path: string;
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