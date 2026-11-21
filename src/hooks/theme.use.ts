import { useEffect, useState } from "react";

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

export const applyStoredTheme = (): void => {
	const theme = stored();
	if (theme === "system") document.documentElement.removeAttribute("data-theme");
	else document.documentElement.setAttribute("data-theme", theme);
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