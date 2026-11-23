export type RealtimeNode = "ready" | "owner" | "overview" | "files" | "storage" | "projects" | "devices" | "tasks" | "journal" | "settings" | "notifications";

export const REALTIME_PARENT: Record<RealtimeNode, RealtimeNode | null> = {
	ready: null,
	owner: "ready",
	overview: "owner",
	files: "owner",
	storage: "owner",
	projects: "owner",
	devices: "owner",
	tasks: "owner",
	journal: "owner",
	settings: "owner",
	notifications: "owner"
}