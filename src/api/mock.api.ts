export const mocked = async <T>(make: () => T, delayMs = 350): Promise<T> => {
	await new Promise(resolve => setTimeout(resolve, delayMs * ((window as { __shellyMockSlow?: number }).__shellyMockSlow ?? 1)));
	return make();
}