import { command } from "@/api/tauri.api";
import { ProjectWindow } from "@/interfaces/projects.interface";

const sizeOf = (window: ProjectWindow | null) => (window ? { width: window.width, height: window.height } : null);

export const projectWindowApi = {
	open: (project: string, window: ProjectWindow | null): Promise<void> => command<void>("project_window_open", { project, size: sizeOf(window), hasTitlebar: window?.titlebar !== false }),
	setTitlebar: (project: string, hasTitlebar: boolean): Promise<void> => command<void>("project_window_titlebar", { project, hasTitlebar }, () => Promise.resolve()).catch(() => undefined),
	setIcon: (project: string, name: string, png: Uint8Array): Promise<void> => command<void>("project_window_icon", { project, name, png: Array.from(png) }).catch(() => undefined),
	hasShortcut: (project: string): Promise<boolean> => command<boolean>("project_shortcut_exists", { project }, () => Promise.resolve(false)).catch(() => false),
	createShortcut: (project: string, name: string, png: Uint8Array, window: ProjectWindow | null): Promise<void> => command<void>("project_shortcut_create", { project, name, png: Array.from(png), size: sizeOf(window) })
		.then(() => command<void>("project_window_titlebar", { project, hasTitlebar: window?.titlebar !== false }, () => Promise.resolve())),
	removeShortcut: (project: string): Promise<void> => command<void>("project_shortcut_remove", { project }),
	forget: (project: string): Promise<void> => command<void>("project_window_forget", { project }, () => Promise.resolve()).catch(() => undefined)
}