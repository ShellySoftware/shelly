export type GpuVendor = "nvidia" | "intel" | "amd" | "other";

export type GpuIssue = "no-driver" | "no-toolkit";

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
}

export interface GpuState {
	cards: GpuCard[];
}