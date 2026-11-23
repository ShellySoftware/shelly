export const mocked = async <T>(make: () => T, delayMs = 350): Promise<T> => {
	await new Promise(resolve => setTimeout(resolve, delayMs * ((window as { __shellyMockSlow?: number }).__shellyMockSlow ?? 1)));
	return make();
}

export const isPreview = (): boolean => "__webviewPreview" in window;
export const previewOr = <T>(real: () => Promise<T>, mock: () => T, delayMs?: number): Promise<T> => (isPreview() ? mocked(mock, delayMs) : real());