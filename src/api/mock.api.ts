export const mocked = async <T>(make: () => T, delayMs = 350): Promise<T> => {
	await new Promise(resolve => setTimeout(resolve, delayMs));
	return make();
}