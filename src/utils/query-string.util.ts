const encode = (value: string): string => encodeURIComponent(value).replace(/[!'()*~]/g, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

export const queryString = (params: Record<string, string | number | null | undefined>): string => {
	const pairs = Object.entries(params)
		.filter((entry): entry is [string, string | number] => entry[1] !== null && entry[1] !== undefined && entry[1] !== "")
		.map(([key, value]) => `${encode(key)}=${encode(String(value))}`);
	return pairs.length > 0 ? `?${pairs.join("&")}` : "";
}