import { Localized } from "@/interfaces/localized.interface";

export interface TaskRun {
	id: number;
	startedAt: number;
	durationMs: number;
	result: "success" | "failed";
	output: string;
}

export interface Task {
	id: string;
	name: Localized;
	owner: { kind: "core" } | { kind: "project"; id: string; name: Localized; isRunning: boolean };
	schedule: Localized;
	scheduleSource: string;
	isEnabled: boolean;
	nextRunAt: number | null;
	runs: TaskRun[];
}