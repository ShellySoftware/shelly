export type GpuVendor = "nvidia" | "intel" | "amd" | "other";

export type GpuIssue = "no-driver" | "no-toolkit";

export type GpuImageState = "missing" | "building" | "ready" | "failed";

export interface GpuCheck {
	at: number;
	isWorking: boolean;
	device: string | null;
	durationMs: number;
	message: string | null;
}

export interface GpuCard {
	id: string;
	vendor: GpuVendor;
	name: string;
	isIntegrated: boolean;
	memoryBytes: number | null;
	memoryUsedBytes: number | null;
	load: number | null;
	temperature: number | null;
	issue: GpuIssue | null;
	isShared: boolean;
	check: GpuCheck | null;
}

export interface GpuJob {
	id: string;
	projectId: string | null;
	label: string;
	cardId: string | null;
	state: "waiting" | "running";
	queuedAt: number;
	startedAt: number | null;
}

export interface GpuState {
	cards: GpuCard[];
	jobs: GpuJob[];
	image: GpuImageState;
}