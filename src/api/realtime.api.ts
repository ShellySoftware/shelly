import { command, subscribe } from "@/api/tauri.api";
import { RealtimeMessage, SessionEndReason } from "@/interfaces/realtime.interface";

export const realtimeApi = {
	isConnected: (): Promise<boolean> => command<boolean>("realtime_is_connected").catch(() => false),
	onState: (handler: (isConnected: boolean) => void): (() => void) => subscribe<boolean>("realtime:state", handler),
	onEvent: (handler: (message: RealtimeMessage) => void): (() => void) => subscribe<RealtimeMessage>("realtime:event", handler),
	onSessionEnded: (handler: (reason: SessionEndReason) => void): (() => void) => subscribe<SessionEndReason>("session:ended", handler)
}