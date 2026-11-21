import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { command } from "@/api/tauri.api";

export const windowApi = {
	isAvailable: (): boolean => isTauri(),
	showSystemMenu: (): Promise<void> => command<void>("show_window_menu", {}, () => Promise.resolve()),
	minimize: async (): Promise<void> => {
		if (isTauri()) await getCurrentWindow().minimize();
	},
	toggleMaximize: async (): Promise<void> => {
		if (isTauri()) await getCurrentWindow().toggleMaximize();
	},
	close: async (): Promise<void> => {
		if (isTauri()) await getCurrentWindow().close();
	},
	onMaximizeChange: (callback: (isMaximized: boolean) => void): (() => void) => {
		if (!isTauri()) return () => undefined;
		const appWindow = getCurrentWindow();
		let previous: boolean | undefined;
		let stop: (() => void) | null = null;
		let isStopped = false;
		const check = () => void appWindow.isMaximized().then(isMaximized => {
			if (isMaximized === previous) return;
			previous = isMaximized;
			callback(isMaximized);
		});
		check();
		void appWindow.onResized(check).then(unlisten => {
			if (isStopped) unlisten();
			else stop = unlisten;
		});
		return () => {
			isStopped = true;
			stop?.();
		}
	}
}