import { call } from "@/api/http.api";

export const sessionApi = {
	isSignedIn: () => call<boolean>("session_is_signed_in"),
	signOut: () => call<void>("session_sign_out")
}