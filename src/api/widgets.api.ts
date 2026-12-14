import { projectsApi } from "@/api/projects.api";
import { command, subscribe } from "@/api/tauri.api";
import { ProjectWidget, WidgetSize } from "@/interfaces/projects.interface";

export interface PlacedWidget {
	key: string;
	project: string;
	widget: string;
	page: string;
	size: WidgetSize;
	min: WidgetSize;
	max: WidgetSize;
	isResizable: boolean;
	isOnTop: boolean;
	position: [number, number] | null;
}

export interface WidgetGlass {
	isBlurred: boolean;
	radius: number;
}

const newWidgetOf = (project: string, widget: ProjectWidget) => (
	{ project, widget: widget.id, page: widget.page, size: widget.size, min: widget.min, max: widget.max, isResizable: widget.isResizable }
);

const reload = (project: string, key: string | null): Promise<void> => projectsApi.get(project).then(found => command<void>("widgets_reload", {
	project,
	widgets: (found.widgets ?? []).map(widget => newWidgetOf(project, widget)),
	key
}, () => Promise.resolve()));

export const widgetsApi = {
	list: (): Promise<PlacedWidget[]> => command<PlacedWidget[]>("widgets_list", {}, () => Promise.resolve([])).catch(() => []),
	get: (key: string): Promise<PlacedWidget | null> => command<PlacedWidget | null>("widget_get", { key }, () => Promise.resolve(null)).catch(() => null),
	add: (project: string, widget: ProjectWidget): Promise<PlacedWidget> => command<PlacedWidget>("widget_add", {
		widget: newWidgetOf(project, widget)
	}),
	reload: (key: string, project: string): Promise<void> => reload(project, key),
	reloadProject: (project: string): Promise<void> => reload(project, null),
	remove: (key: string): Promise<void> => command<void>("widget_remove", { key }),
	setOnTop: (key: string, isOnTop: boolean): Promise<void> => command<void>("widget_set_on_top", { key, isOnTop }),
	painted: (key: string): void => void command<void>("widget_painted", { key }, () => Promise.resolve()).catch(() => undefined),
	setGlass: (key: string, isOn: boolean): Promise<WidgetGlass> => command<WidgetGlass>("widget_set_glass", { key, isOn }, () => Promise.resolve({ isBlurred: false, radius: 14 })),
	onHover: (handler: (isOver: boolean) => void): (() => void) => subscribe<boolean>("widget:hover", handler),
	onChanged: (handler: (widgets: PlacedWidget[]) => void): (() => void) => subscribe<PlacedWidget[]>("widgets:changed", handler)
}