import { command } from "@/api/tauri.api";
import { WidgetSize } from "@/interfaces/projects.interface";

export const projectWindowApi = {
	open: (project: string, size: WidgetSize | null): Promise<void> => command<void>("project_window_open", { project, size }),
	setIcon: (project: string, name: string, png: Uint8Array): Promise<void> => command<void>("project_window_icon", { project, name, png: Array.from(png) }).catch(() => undefined),
	hasShortcut: (project: string): Promise<boolean> => command<boolean>("project_shortcut_exists", { project }, () => Promise.resolve(false)).catch(() => false),
	createShortcut: (project: string, name: string, png: Uint8Array, size: WidgetSize | null): Promise<void> => command<void>("project_shortcut_create", { project, name, png: Array.from(png), size }),
	removeShortcut: (project: string): Promise<void> => command<void>("project_shortcut_remove", { project }),
	forget: (project: string): Promise<void> => command<void>("project_window_forget", { project }, () => Promise.resolve()).catch(() => undefined)
}