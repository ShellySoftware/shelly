import { useEffect } from "react";
import { useLatest } from "@/hooks/latest.use";
import { realtimeApi } from "@/api/realtime.api";

export const useRealtimeEvent = (event: string, handler: (data: unknown) => void) => {
	const handlerRef = useLatest(handler);

	useEffect(() => realtimeApi.onEvent(message => {
		if (message.event === event) handlerRef.current(message.data);
	}), [event]);
}