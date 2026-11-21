export const PRESSED_ATTRIBUTE = "data-pressed";

export const trackPrimaryPress = (): void => {
	let pressed: HTMLButtonElement | null = null;

	const setPressed = (isPressed: boolean) => {
		if (!pressed) return;
		if (isPressed) pressed.setAttribute(PRESSED_ATTRIBUTE, "");
		else pressed.removeAttribute(PRESSED_ATTRIBUTE);
	}

	const release = () => {
		setPressed(false);
		pressed = null;
	}

	const press = (button: HTMLButtonElement | null) => {
		release();
		pressed = button;
		setPressed(true);
	}

	window.addEventListener("pointerdown", (event) => {
		if (event.button !== 0) return;
		press((event.target as Element | null)?.closest("button") ?? null);
	}, true);
	window.addEventListener("pointerover", (event) => {
		if (pressed && pressed.contains(event.target as Node)) setPressed(true);
	}, true);
	window.addEventListener("pointerout", (event) => {
		if (pressed && !pressed.contains(event.relatedTarget as Node | null)) setPressed(false);
	}, true);
	window.addEventListener("pointerup", release, true);
	window.addEventListener("pointercancel", release, true);
	window.addEventListener("keydown", (event) => {
		if (event.key !== " " || event.repeat) return;
		const target = document.activeElement;
		if (target instanceof HTMLButtonElement) press(target);
	}, true);
	window.addEventListener("keyup", (event) => {
		if (event.key === " ") release();
	}, true);
	window.addEventListener("blur", release);
}