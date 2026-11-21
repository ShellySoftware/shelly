export const EMPTY_VALUE_SIZES = [
	"s14", "s16", "s20", "s24"
] as const;

export type EmptyValueSize = typeof EMPTY_VALUE_SIZES[number];

export const TEXT_SIZES = [
	"s10", "s12", "s14", "s16", "s18", "s20", "s24", "s28", "s32", "s44", "s52", "s64"
] as const;

export type TextSize = typeof TEXT_SIZES[number];

export const TEXT_WEIGHTS = [
	"w400", "w500", "w600", "w700", "w800"
] as const;

export type TextWeight = typeof TEXT_WEIGHTS[number];