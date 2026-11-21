export type RealtimeNode = "ready" | "owner" | "overview" | "storage" | "projects" | "devices";

export const REALTIME_PARENT: Record<RealtimeNode, RealtimeNode | null> = {
	ready: null,
	owner: "ready",
	overview: "owner",
	storage: "owner",
	projects: "owner",
	devices: "owner"
}