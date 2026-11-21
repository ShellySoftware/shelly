export type RealtimeNode = "ready" | "owner" | "overview" | "devices";

export const REALTIME_PARENT: Record<RealtimeNode, RealtimeNode | null> = {
	ready: null,
	owner: "ready",
	overview: "owner",
	devices: "owner"
}