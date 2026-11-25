export const IS_MAC = /Mac|iPhone|iPad/i.test(navigator.userAgent);
export const SEARCH_SHORTCUT = IS_MAC ? "⌘ K" : "Ctrl K";