import { useEffect } from "react";
import { useLatest } from "@/hooks/latest.use";
import { useRealtime } from "@/context/realtime.context";
import { REALTIME_PARENT, RealtimeNode } from "@/constants/realtime-tree.constant";
import { RealtimeNodeStatus } from "@/interfaces/realtime.interface";

const RETRY_DELAYS_MS = [2_000, 5_000, 15_000, 30_000];

export const useRealtimeNode = (node: RealtimeNode, sync: () => Promise<void>): { status: RealtimeNodeStatus; isAvailable: boolean } => {
	const { epoch, statuses, isReady, setStatus } = useRealtime();
	const isParentReady = isReady(REALTIME_PARENT[node]);
	const syncRef = useLatest(sync);

	useEffect(() => {
		if (!isParentReady) {
			setStatus(node, "waiting");
			return;
		}
		let isActive = true;
		let attempt = 0;
		let retry: ReturnType<typeof setTimeout> | undefined;
		const run = () => {
			setStatus(node, "syncing");
			syncRef.current().then(() => {
				if (isActive) setStatus(node, "ready");
			}, () => {
				if (!isActive) return;
				setStatus(node, "error");
				retry = setTimeout(run, RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]);
				attempt++;
			});
		}
		run();
		return () => {
			isActive = false;
			clearTimeout(retry);
		}
	}, [node, isParentReady, epoch, setStatus]);

	useEffect(() => () => setStatus(node, null), [node, setStatus]);

	return { status: statuses[node] ?? "waiting", isAvailable: isParentReady }
}