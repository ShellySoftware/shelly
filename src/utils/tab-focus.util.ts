let isLastKeyTab = false;

export const trackTabFocus = (): void => {
	window.addEventListener("keydown", (event) => {
		isLastKeyTab = event.key === "Tab";
	}, true);
	window.addEventListener("pointerdown", () => {
		isLastKeyTab = false;
	}, true);
}

export const isFocusFromTab = (): boolean => isLastKeyTab;