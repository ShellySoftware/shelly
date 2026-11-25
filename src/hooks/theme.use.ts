import { useEffect, useRef, useState } from "react";
import { appApi } from "@/api/app.api";

export type Theme = "system" | "light" | "dark";

const THEME_KEY = "shelly.theme";
const THEME_EVENT = "shelly:theme";
const THEMES: Theme[] = ["system", "light", "dark"];

const stored = (): Theme => {
	try {
		const value = localStorage.getItem(THEME_KEY);
		return THEMES.find(theme => theme === value) ?? "system";
	} catch {
		return "system";
	}
}

const switchSmoothly = (change: () => void): void => {
	const root = document.documentElement;
	const finish = () => root.removeAttribute("data-theme-switching");
	root.setAttribute("data-theme-switching", "");
	if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
		change();
		requestAnimationFrame(() => requestAnimationFrame(finish));
		return;
	}
	void document.startViewTransition(change).finished.finally(finish);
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
	matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => switchSmoothly(syncWindowBackground));
	window.addEventListener("storage", event => {
		if (event.key !== THEME_KEY) return;
		switchSmoothly(applyStoredTheme);
		window.dispatchEvent(new Event(THEME_EVENT));
	});
}

export const useTheme = () => {
	const [theme, setTheme] = useState<Theme>(stored);
	const appliedRef = useRef(theme);

	useEffect(() => {
		const follow = () => {
			appliedRef.current = stored();
			setTheme(appliedRef.current);
		}
		window.addEventListener(THEME_EVENT, follow);
		return () => window.removeEventListener(THEME_EVENT, follow);
	}, []);

	useEffect(() => {
		if (appliedRef.current === theme) return;
		appliedRef.current = theme;
		try {
			localStorage.setItem(THEME_KEY, theme);
		} catch {
			return;
		} finally {
			switchSmoothly(applyStoredTheme);
		}
	}, [theme]);

	return { theme, setTheme, next: () => setTheme(THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]) }
}