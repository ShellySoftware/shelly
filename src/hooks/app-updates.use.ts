import { useEffect, useSyncExternalStore } from "react";
import { updatesApi } from "@/api/updates.api";
import { AppUpdates } from "@/interfaces/updates.interface";

const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;

let updates: AppUpdates | null = null;
let serverVersion: string | null = null;
let request = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	if (!timer) timer = setInterval(() => void appUpdatesStore.refresh(), CHECK_EVERY_MS);
	return () => {
		listeners.delete(listener);
		if (listeners.size > 0 || !timer) return;
		clearInterval(timer);
		timer = undefined;
	}
}

export const appUpdatesStore = {
	refresh: (): Promise<void> => {
		const current = ++request;
		return updatesApi.app(serverVersion).then(found => {
			if (request !== current) return;
			updates = found;
			listeners.forEach(listener => listener());
		}).catch(() => undefined);
	}
}

export const useAppUpdates = (version?: string | null): AppUpdates | null => {
	const current = useSyncExternalStore(subscribe, () => updates);

	useEffect(() => {
		if (version !== undefined) serverVersion = version;
		void appUpdatesStore.refresh();
	}, [version]);

	return current;
}