import { useEffect, useRef, useState } from "react";

export interface ListEntry<T> {
	item: T;
	key: string;
	isPresent: boolean;
	isNew: boolean;
}

const LEAVE_MS = 320;

export const useLeavingList = <T>(items: T[], keyOf: (item: T) => string): ListEntry<T>[] => {
	const [leaving, setLeaving] = useState<Map<string, { item: T; index: number }>>(() => new Map());
	const previousRef = useRef(items);
	const keyOfRef = useRef(keyOf);
	const firstKeysRef = useRef<Set<string> | null>(null);
	keyOfRef.current = keyOf;
	if (firstKeysRef.current === null) firstKeysRef.current = new Set(items.map(keyOf));
	const firstKeys = firstKeysRef.current;

	useEffect(() => {
		const keyFor = keyOfRef.current;
		const keys = new Set(items.map(keyFor));
		const gone = previousRef.current.map((item, index) => ({ item, index })).filter(({ item }) => !keys.has(keyFor(item)));
		previousRef.current = items;
		setLeaving(current => {
			const next = new Map([...current].filter(([key]) => !keys.has(key)));
			for (const entry of gone) next.set(keyFor(entry.item), entry);
			return next.size === current.size && [...next.keys()].every(key => current.has(key)) ? current : next;
		});
		if (gone.length === 0) return;
		setTimeout(() => setLeaving(current => {
			const next = new Map(current);
			for (const entry of gone) next.delete(keyFor(entry.item));
			return next;
		}), LEAVE_MS);
	}, [items]);

	const entries: ListEntry<T>[] = items.map(item => {
		const key = keyOf(item);
		return { item, key, isPresent: true, isNew: !firstKeys.has(key) };
	});
	for (const [key, { item, index }] of [...leaving].sort((left, right) => left[1].index - right[1].index)) {
		entries.splice(Math.min(index, entries.length), 0, { item, key, isPresent: false, isNew: false });
	}
	return entries;
}