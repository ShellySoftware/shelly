import { call, request } from "@/api/http.api";

export const ownerApi = {
	state: () => request<{ isSetUp: boolean }>("GET", "/owner/state"),
	startSetup: (setupKey: string, password: string) => (
		request<{ setupToken: string; otpauthUrl: string }>("POST", "/owner/setup/start", { setupKey, password })
	),
	finishSetup: (setupToken: string, code: string) => call<{ recoveryCodes: string[] }>("owner_setup_finish", { setupToken, code }),
	signIn: (password: string, code: string) => call<void>("owner_sign_in", { password, code })
}