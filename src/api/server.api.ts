import { call } from "@/api/http.api";
import { command, subscribe } from "@/api/tauri.api";
import { mocked } from "@/api/mock.api";
import { FoundServer, SavedServer } from "@/interfaces/access.interface";
import { foundServersMock, savedServersMock } from "@/mock/access.mock";

export const serverApi = {
	address: () => call<string | null>("server_address"),
	connect: (address: string) => call<string>("server_connect", { address }),
	list: (): Promise<SavedServer[]> => command<SavedServer[]>("server_list", {}, () => mocked(savedServersMock, 200)).catch(() => []),
	switch: (key: string) => call<string>("server_switch", { key }),
	remove: (key: string) => call<void>("server_remove", { key }),
	find: (): Promise<FoundServer[]> => command<FoundServer[]>("server_find", {}, () => mocked(foundServersMock, 2500)).catch(() => []),
	locate: (): Promise<string | null> => command<string | null>("server_locate", {}, () => Promise.resolve(null)).catch(() => null),
	onChanged: (handler: () => void) => subscribe<null>("servers:changed", () => handler())
}