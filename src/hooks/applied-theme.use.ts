import { useSyncExternalStore } from "react";

const DARK = "(prefers-color-scheme: dark)";

const read = (): "light" | "dark" => {
	const chosen = document.documentElement.getAttribute("data-theme");
	if (chosen === "light" || chosen === "dark") return chosen;
	return matchMedia(DARK).matches ? "dark" : "light";
}

const subscribe = (listener: () => void): (() => void) => {
	const observer = new MutationObserver(listener);
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
	const media = matchMedia(DARK);
	media.addEventListener("change", listener);
	return () => {
		observer.disconnect();
		media.removeEventListener("change", listener);
	}
}

export const useAppliedTheme = (): "light" | "dark" => useSyncExternalStore(subscribe, read);