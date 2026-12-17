import { useSyncExternalStore } from "react";
import { realtimeApi } from "@/api/realtime.api";

export interface ServerConnection {
	isConnected: boolean | null;
	epoch: number;
}

const UNKNOWN: ServerConnection = { isConnected: null, epoch: 0 }

let state = UNKNOWN;
let stop: (() => void) | null = null;
const listeners = new Set<() => void>();

const apply = (isConnected: boolean) => {
	if (state.isConnected === isConnected) return;
	state = { isConnected, epoch: isConnected ? state.epoch + 1 : state.epoch }
	listeners.forEach(listener => listener());
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	if (!stop) {
		stop = realtimeApi.onState(apply);
		void realtimeApi.isConnected().then(apply);
	}
	return () => {
		listeners.delete(listener);
		if (listeners.size > 0 || !stop) return;
		stop();
		stop = null;
		state = UNKNOWN;
	}
}

export const useServerConnection = (): ServerConnection => useSyncExternalStore(subscribe, () => state);