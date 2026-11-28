const BLOCKED_WITH_CONTROL = new Set(["p", "f", "g", "h", "j", "u", "s", "o", "r", "n", "e", "d", "l", "t", "w", "=", "+", "-", "0"]);
const BLOCKED_WITH_CONTROL_SHIFT = new Set(["p", "f", "g", "r", "n", "o", "s", "b", "a", "m", "delete", "+", "=", "-"]);
const DEVTOOLS_WITH_CONTROL_SHIFT = new Set(["i", "j", "c"]);
const BLOCKED_KEYS = new Set(["F1", "F3", "F5", "F6", "F7", "F10", "F11", "BrowserBack", "BrowserForward", "BrowserRefresh", "BrowserSearch", "BrowserHome", "BrowserFavorites", "BrowserStop"]);

const isBrowserShortcut = (event: KeyboardEvent): boolean => {
	const key = event.key.toLowerCase();
	const hasControl = event.ctrlKey || event.metaKey;
	if (BLOCKED_KEYS.has(event.key)) return true;
	if (event.key === "F12") return !import.meta.env.DEV;
	if (event.altKey && !hasControl && (event.key === "ArrowLeft" || event.key === "ArrowRight" || key === "home")) return true;
	if (!hasControl || event.altKey) return false;
	if (event.shiftKey) return BLOCKED_WITH_CONTROL_SHIFT.has(key) || (DEVTOOLS_WITH_CONTROL_SHIFT.has(key) && !import.meta.env.DEV);
	return BLOCKED_WITH_CONTROL.has(key);
}

export const blockBrowserShortcuts = (): void => {
	window.addEventListener("keydown", (event) => {
		if (isBrowserShortcut(event)) event.preventDefault();
	});
	window.addEventListener("wheel", (event) => {
		if (event.ctrlKey) event.preventDefault();
	}, { passive: false });
}

export const blockBrowserMenu = (): void => {
	if (import.meta.env.DEV) return;
	window.addEventListener("contextmenu", (event) => event.preventDefault());
}