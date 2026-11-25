import { useCallback, useState } from "react";

const readStored = <T,>(key: string, fallback: T, isValid: (value: unknown) => value is T): T => {
	try {
		const stored = localStorage.getItem(key);
		if (stored === null) return fallback;
		const parsed: unknown = JSON.parse(stored);
		return isValid(parsed) ? parsed : fallback;
	} catch {
		return fallback;
	}
}

export const isStringList = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === "string");

export const isString = (value: unknown): value is string => typeof value === "string";

export const useStoredState = <T,>(key: string, fallback: T, isValid: (value: unknown) => value is T): [T, (next: T | ((current: T) => T)) => void] => {
	const [value, setValue] = useState(() => readStored(key, fallback, isValid));

	const set = useCallback((next: T | ((current: T) => T)) => {
		setValue(current => {
			const resolved = typeof next === "function" ? (next as (current: T) => T)(current) : next;
			try {
				localStorage.setItem(key, JSON.stringify(resolved));
			} catch {
				return resolved;
			}
			return resolved;
		});
	}, [key]);

	return [value, set];
}