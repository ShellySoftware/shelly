const partsOf = (version: string): number[] | null => {
	const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z.]+)?$/.exec(version.trim());
	return match ? match.slice(1).map(Number) : null;
}

export const isNewer = (left: string | null | undefined, right: string | null | undefined): boolean => {
	const a = left ? partsOf(left) : null;
	const b = right ? partsOf(right) : null;
	if (!a || !b) return false;
	for (let index = 0; index < 3; index++) if (a[index] !== b[index]) return a[index] > b[index];
	return false;
}