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

export const widgetsApi = {
	list: (): Promise<PlacedWidget[]> => command<PlacedWidget[]>("widgets_list", {}, () => Promise.resolve([])).catch(() => []),
	get: (key: string): Promise<PlacedWidget | null> => command<PlacedWidget | null>("widget_get", { key }, () => Promise.resolve(null)).catch(() => null),
	add: (project: string, widget: ProjectWidget): Promise<PlacedWidget> => command<PlacedWidget>("widget_add", {
		widget: { project, widget: widget.id, page: widget.page, size: widget.size, min: widget.min, max: widget.max, isResizable: widget.isResizable }
	}),
	remove: (key: string): Promise<void> => command<void>("widget_remove", { key }),
	setOnTop: (key: string, isOnTop: boolean): Promise<void> => command<void>("widget_set_on_top", { key, isOnTop }),
	onHover: (handler: (isOver: boolean) => void): (() => void) => subscribe<boolean>("widget:hover", handler),
	onChanged: (handler: (widgets: PlacedWidget[]) => void): (() => void) => subscribe<PlacedWidget[]>("widgets:changed", handler)
}