export type RealtimeNodeStatus = "waiting" | "syncing" | "ready" | "error";

export type SessionEndReason = "signed-out" | "revoked" | "expired" | "unauthorized";

export interface RealtimeMessage {
	event: string;
	data: unknown;
}