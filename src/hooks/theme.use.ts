import { useEffect, useState } from "react";
import { appApi } from "@/api/app.api";

export type Theme = "system" | "light" | "dark";

const THEME_KEY = "shelly.theme";
const THEMES: Theme[] = ["system", "light", "dark"];

const stored = (): Theme => {
	try {
		const value = localStorage.getItem(THEME_KEY);
		return THEMES.find(theme => theme === value) ?? "system";
	} catch {
		return "system";
	}
}

const syncWindowBackground = (): void => {
	const color = getComputedStyle(document.documentElement).getPropertyValue("--base-color-bg-primary").trim();
	if (color) void appApi.setBackground(color).catch(() => undefined);
}

export const applyStoredTheme = (): void => {
	const theme = stored();
	if (theme === "system") document.documentElement.removeAttribute("data-theme");
	else document.documentElement.setAttribute("data-theme", theme);
	syncWindowBackground();
}

export const followSystemTheme = (): void => {
	matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncWindowBackground);
}

export const useTheme = () => {
	const [theme, setTheme] = useState<Theme>(stored);

	useEffect(() => {
		try {
			localStorage.setItem(THEME_KEY, theme);
		} catch {
			return;
		} finally {
			applyStoredTheme();
		}
	}, [theme]);

	return { theme, setTheme, next: () => setTheme(THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]) }
}