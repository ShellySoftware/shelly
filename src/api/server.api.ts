import { call } from "@/api/http.api";

export const serverApi = {
	address: () => call<string | null>("server_address"),
	connect: (address: string) => call<string>("server_connect", { address }),
	forget: () => call<void>("server_forget")
}