const LATIN: Record<string, string> = {
	а: "a", б: "b", в: "v", г: "g", ґ: "g", д: "d", е: "e", ё: "e", є: "ye", ж: "zh", з: "z", и: "i", і: "i", ї: "yi", й: "y",
	к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch",
	ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya"
};

export const transliterate = (text: string): string => [...text.toLowerCase()].map(char => LATIN[char] ?? char).join("");

export const slugOf = (text: string, limit = 32): string => transliterate(text)
	.normalize("NFKD")
	.replace(/[^a-z0-9]+/g, "-")
	.replace(/^[^a-z]+/, "")
	.slice(0, limit)
	.replace(/-+$/, "");