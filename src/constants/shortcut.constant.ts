export const IS_MAC = /Mac|iPhone|iPad/i.test(navigator.userAgent);
export const SEARCH_SHORTCUT = IS_MAC ? "⌘ K" : "Ctrl K";
export const FIND_FILE_SHORTCUT = IS_MAC ? "⌘ P" : "Ctrl P";
export const FIND_TEXT_SHORTCUT = IS_MAC ? "⌘ ⇧ F" : "Ctrl Shift F";
export const FORMAT_SHORTCUT = IS_MAC ? "⌥ ⇧ F" : "Shift Alt F";
export const CLEAR_SELECTION_SHORTCUT = "Esc";