import { command } from "@/api/tauri.api";

export const appApi = {
	setBackground: (color: string): Promise<void> => command<void>("app_set_background", { color }, () => Promise.resolve()),
	setLanguage: (language: string): Promise<void> => command<void>("app_set_language", { language }, () => Promise.resolve())
}