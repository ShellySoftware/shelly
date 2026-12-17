import { Localized } from "@/interfaces/localized.interface";

const UNITS = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"] as const;
export const pickLocalized = (text: Localized, language: string): string => (language === "ru" ? text.ru : text.en);

export const formatBytes = (bytes: number, language: string): string => {
	const index = Math.min(UNITS.length - 1, Math.max(0, Math.floor(Math.log10(Math.max(bytes, 1)) / 3)));
	const value = bytes / 1000 ** index;
	return new Intl.NumberFormat(language, {
		style: "unit",
		unit: UNITS[index],
		unitDisplay: "short",
		maximumFractionDigits: value < 10 && index > 0 ? 2 : 1
	}).format(value);
}

export const formatMemory = (bytes: number, language: string): string => {
	const index = Math.min(UNITS.length - 1, Math.max(0, Math.floor(Math.log2(Math.max(bytes, 1)) / 10)));
	const value = bytes / 1024 ** index;
	return new Intl.NumberFormat(language, {
		style: "unit",
		unit: UNITS[index],
		unitDisplay: "short",
		maximumFractionDigits: value < 10 && index > 0 ? 1 : 0
	}).format(value);
}

export const formatPercent = (fraction: number, language: string): string => (
	new Intl.NumberFormat(language, { style: "percent", maximumFractionDigits: 0 }).format(fraction)
);

const RELATIVE_STEPS: [Intl.RelativeTimeFormatUnit, number][] = [["minute", 60], ["hour", 24], ["day", 7], ["week", 4.35], ["month", 12], ["year", Infinity]];

export const formatRelative = (time: number, language: string, now = Date.now()): string => {
	let value = (time - now) / 60000;
	if (Math.abs(value) < 1) return new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(0, "minute");
	for (const [unit, size] of RELATIVE_STEPS) {
		if (Math.abs(value) < size) return new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(Math.round(value), unit);
		value /= size;
	}
	return "";
}

export const formatSpan = (seconds: number, language: string): string => (
	seconds < 3600
		? new Intl.NumberFormat(language, { style: "unit", unit: "minute", unitDisplay: "short" }).format(Math.max(1, Math.round(seconds / 60)))
		: new Intl.NumberFormat(language, { style: "unit", unit: "hour", unitDisplay: "short", maximumFractionDigits: seconds < 36000 ? 1 : 0 }).format(seconds / 3600)
);

export const formatDays = (milliseconds: number, language: string): string => (
	new Intl.NumberFormat(language, { style: "unit", unit: "day", unitDisplay: "short" }).format(Math.floor(milliseconds / 86400000))
);

export const formatWeekday = (time: number, language: string): string => (
	new Intl.DateTimeFormat(language, { weekday: "short" }).format(time)
);