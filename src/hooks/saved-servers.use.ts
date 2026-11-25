import { useCallback, useEffect, useState } from "react";
import { serverApi } from "@/api/server.api";
import { SavedServer } from "@/interfaces/access.interface";

export const useSavedServers = (): [SavedServer[], () => void] => {
	const [servers, setServers] = useState<SavedServer[]>([]);
	const reload = useCallback(() => void serverApi.list().then(setServers), []);

	useEffect(() => {
		reload();
		return serverApi.onChanged(reload);
	}, [reload]);

	return [servers, reload];
}