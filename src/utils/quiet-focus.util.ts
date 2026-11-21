export const QUIET_FOCUS_ATTRIBUTE = "data-focus-quiet";

const SILENT_KEYS = new Set(["Escape", "Shift", "Control", "Alt", "Meta"]);

export const quietFocusAfterMouseEscape = (): void => {
	let lastInput: "pointer" | "keyboard" = "pointer";
	let quiet: Element | null = null;
	let isNextFocusQuiet = false;

	const release = () => {
		quiet?.removeAttribute(QUIET_FOCUS_ATTRIBUTE);
		quiet = null;
	}

	window.addEventListener("pointerdown", () => {
		lastInput = "pointer";
		isNextFocusQuiet = false;
	}, true);
	window.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && lastInput === "pointer") {
			release();
			quiet = document.activeElement;
			quiet?.setAttribute(QUIET_FOCUS_ATTRIBUTE, "");
			isNextFocusQuiet = true;
			return;
		}
		if (SILENT_KEYS.has(event.key)) return;
		lastInput = "keyboard";
		isNextFocusQuiet = false;
		release();
	}, true);
	window.addEventListener("focusout", (event) => {
		if (event.target === quiet) release();
	}, true);
	window.addEventListener("focusin", (event) => {
		if (!isNextFocusQuiet || !(event.target instanceof Element)) return;
		isNextFocusQuiet = false;
		release();
		quiet = event.target;
		quiet.setAttribute(QUIET_FOCUS_ATTRIBUTE, "");
	}, true);
}