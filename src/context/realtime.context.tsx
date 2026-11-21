import React, { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { realtimeApi } from "@/api/realtime.api";
import { REALTIME_PARENT, RealtimeNode } from "@/constants/realtime-tree.constant";
import { RealtimeNodeStatus } from "@/interfaces/realtime.interface";

interface RealtimeContextValue {
	isConnected: boolean;
	epoch: number;
	statuses: Partial<Record<RealtimeNode, RealtimeNodeStatus>>;
	isReady: (node: RealtimeNode | null) => boolean;
	setStatus: (node: RealtimeNode, status: RealtimeNodeStatus | null) => void;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export const RealtimeProvider: React.FC<PropsWithChildren<{ isSignedIn: boolean }>> = ({ isSignedIn, children }) => {
	const [isConnected, setIsConnected] = useState(false);
	const [epoch, setEpoch] = useState(0);
	const [statuses, setStatuses] = useState<Partial<Record<RealtimeNode, RealtimeNodeStatus>>>({});
	const isConnectedRef = useRef(false);

	useEffect(() => {
		const apply = (next: boolean) => {
			if (isConnectedRef.current === next) return;
			isConnectedRef.current = next;
			setIsConnected(next);
			if (next) setEpoch(current => current + 1);
		}
		const stop = realtimeApi.onState(apply);
		void realtimeApi.isConnected().then(apply);
		return stop;
	}, []);

	const isReady = useCallback((node: RealtimeNode | null): boolean => {
		for (let current = node; current; current = REALTIME_PARENT[current]) {
			if (current === "ready" && !isConnected) return false;
			if (current === "owner" && !isSignedIn) return false;
			if ((statuses[current] ?? "ready") !== "ready") return false;
		}
		return true;
	}, [isConnected, isSignedIn, statuses]);

	const setStatus = useCallback((node: RealtimeNode, status: RealtimeNodeStatus | null) => {
		setStatuses(current => {
			if ((current[node] ?? null) === status) return current;
			const next = { ...current }
			if (status) next[node] = status;
			else delete next[node];
			return next;
		});
	}, []);

	const value = useMemo(() => ({ isConnected, epoch, statuses, isReady, setStatus }), [isConnected, epoch, statuses, isReady, setStatus]);

	return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export const useRealtime = (): RealtimeContextValue => {
	const context = useContext(RealtimeContext);
	if (!context) throw new Error("useRealtime must be used inside RealtimeProvider");
	return context;
}