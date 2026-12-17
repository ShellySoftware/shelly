import { useCallback, useEffect, useState } from "react";

export const useNow = (intervalMs: number, isActive = true): [number, () => void] => {
	const [now, setNow] = useState(Date.now);
	const refresh = useCallback(() => setNow(Date.now()), []);

	useEffect(() => {
		if (!isActive) return;
		refresh();
		const timer = setInterval(refresh, intervalMs);
		return () => clearInterval(timer);
	}, [intervalMs, isActive, refresh]);

	return [now, refresh];
}