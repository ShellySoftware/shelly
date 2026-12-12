import { DockApp, PopupKind } from "@/api/taskbar.api";

export const POPUP_MARGIN = 12;
export const PREVIEW_PADDING = 6;
export const PREVIEW_GAP = 4;
export const PREVIEW_CARD_WIDTH = 220;
export const PREVIEW_CARD_HEIGHT = 168;
export const PREVIEW_LIMIT = 6;
export const MENU_WIDTH = 248;
export const MENU_PADDING = 6;
export const MENU_HEADER = 52;
export const MENU_ITEM = 36;
export const MENU_SEPARATOR = 9;

export interface MenuLine {
	key: string;
	kind: "item" | "separator";
	isDanger?: boolean;
}

export const appMenu = (app: DockApp): MenuLine[] => [
	{ key: "new", kind: "item" },
	{ key: app.isPinned ? "unpin" : "pin", kind: "item" },
	...(app.windows.length > 0 ? [{ key: "separator", kind: "separator" } as const, { key: "close", kind: "item", isDanger: true } as const] : [])
];

export const shellyMenu = (): MenuLine[] => [
	{ key: "open", kind: "item" },
	{ key: "separator", kind: "separator" },
	{ key: "restore", kind: "item" }
];

const menuHeight = (lines: MenuLine[], hasHeader: boolean): number => (
	2 + MENU_PADDING * 2 + (hasHeader ? MENU_HEADER + 4 + 2 : 0) + lines.reduce((sum, line) => sum + (line.kind === "separator" ? MENU_SEPARATOR : MENU_ITEM), 0) + (lines.length - 1) * 2
);

export const popupSize = (kind: PopupKind, app: DockApp | null): { width: number; height: number } => {
	if (kind === "preview" && app) {
		const count = Math.min(app.windows.length, PREVIEW_LIMIT);
		return {
			width: POPUP_MARGIN * 2 + PREVIEW_PADDING * 2 + count * PREVIEW_CARD_WIDTH + (count - 1) * PREVIEW_GAP + 2,
			height: POPUP_MARGIN * 2 + PREVIEW_PADDING * 2 + PREVIEW_CARD_HEIGHT + 2
		};
	}
	const lines = kind === "shelly" || !app ? shellyMenu() : appMenu(app);
	return { width: POPUP_MARGIN * 2 + MENU_WIDTH + 2, height: POPUP_MARGIN * 2 + menuHeight(lines, kind === "menu") };
}