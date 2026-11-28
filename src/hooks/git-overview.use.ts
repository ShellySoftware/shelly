import { useEffect, useSyncExternalStore } from "react";
import { gitApi } from "@/api/git.api";
import { GitOverview, GitStatus } from "@/interfaces/git.interface";
import { errorMessage } from "@/utils/api-error.util";

export interface GitOverviewState {
	overview: GitOverview | null;
	error: string | null;
	isLoading: boolean;
}

const EMPTY: GitOverviewState = { overview: null, error: null, isLoading: false }

const states = new Map<string, GitOverviewState>();
const requests = new Map<string, number>();
const listeners = new Set<() => void>();

const update = (project: string, patch: Partial<GitOverviewState>) => {
	states.set(project, { ...(states.get(project) ?? EMPTY), ...patch });
	listeners.forEach(listener => listener());
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	}
}

export const gitOverviewStore = {
	refresh: async (project: string): Promise<void> => {
		const request = (requests.get(project) ?? 0) + 1;
		requests.set(project, request);
		update(project, { isLoading: true });
		try {
			const overview = await gitApi.overview(project);
			if (requests.get(project) === request) update(project, { overview, error: null, isLoading: false });
		} catch (caught) {
			if (requests.get(project) === request) update(project, { error: errorMessage(caught), isLoading: false });
		}
	},
	put: (project: string, overview: GitOverview) => {
		requests.set(project, (requests.get(project) ?? 0) + 1);
		update(project, { overview, error: null, isLoading: false });
	},
	putStatus: (project: string, status: GitStatus) => {
		const overview = states.get(project)?.overview;
		if (overview) update(project, { overview: { ...overview, status } });
	}
}

export const useGitOverview = (project: string, isEnabled: boolean, refreshKey: string): GitOverviewState => {
	const state = useSyncExternalStore(subscribe, () => states.get(project) ?? EMPTY);

	useEffect(() => {
		if (isEnabled) void gitOverviewStore.refresh(project);
	}, [project, isEnabled, refreshKey]);

	return state;
}