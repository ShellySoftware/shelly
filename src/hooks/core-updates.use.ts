import { useEffect, useSyncExternalStore } from "react";
import { realtimeApi } from "@/api/realtime.api";
import { updatesApi } from "@/api/updates.api";
import { CoreUpdates } from "@/interfaces/updates.interface";

export interface CoreUpdatesState {
	core: CoreUpdates | null;
	isLoaded: boolean;
	isInstalling: boolean;
}

const INSTALL_POLL_MS = 4000;
const EMPTY: CoreUpdatesState = { core: null, isLoaded: false, isInstalling: false }

let state = EMPTY;
let request = 0;
let timer: ReturnType<typeof setInterval> | undefined;
let stopEvents: (() => void) | null = null;
const listeners = new Set<() => void>();

const isInstallingOf = (core: CoreUpdates | null) => core?.state === "downloading" || core?.state === "installing";

const poll = () => {
	const shouldPoll = listeners.size > 0 && state.isInstalling;
	if (shouldPoll && !timer) timer = setInterval(() => void coreUpdatesStore.refresh(), INSTALL_POLL_MS);
	if (!shouldPoll && timer) {
		clearInterval(timer);
		timer = undefined;
	}
}

const update = (next: CoreUpdatesState) => {
	state = next;
	listeners.forEach(listener => listener());
	poll();
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	if (!stopEvents) {
		stopEvents = realtimeApi.onEvent(message => {
			if (message.event === "updates:updated") void coreUpdatesStore.refresh();
		});
	}
	return () => {
		listeners.delete(listener);
		if (listeners.size === 0) {
			stopEvents?.();
			stopEvents = null;
			request++;
			state = EMPTY;
		}
		poll();
	}
}

export const coreUpdatesStore = {
	refresh: async (): Promise<void> => {
		const current = ++request;
		try {
			const core = await updatesApi.core();
			if (request === current) coreUpdatesStore.put(core);
		} catch {
			if (request === current && !state.isLoaded) update({ ...state, isLoaded: true });
		}
	},
	put: (core: CoreUpdates) => {
		request++;
		update({ core, isLoaded: true, isInstalling: isInstallingOf(core) });
	}
}

export const useCoreUpdates = (refreshKey: string): CoreUpdatesState => {
	const current = useSyncExternalStore(subscribe, () => state);

	useEffect(() => {
		void coreUpdatesStore.refresh();
	}, [refreshKey]);

	return current;
}