import { useEffect, useRef, useState } from "react";

const revealedByScope = new Map<string, Set<string>>();

export const useRevealDelay = (ready: boolean, delay = 500): boolean => {
	const [isReady, setIsReady] = useState(false);

	useEffect(() => {
		if (!ready || isReady) return;
		const timer = setTimeout(() => setIsReady(true), delay);
		return () => clearTimeout(timer);
	}, [ready, isReady, delay]);

	return isReady;
}

const revealedSet = (scope: string): Set<string> => {
	let revealed = revealedByScope.get(scope);
	if (!revealed) {
		revealed = new Set<string>();
		revealedByScope.set(scope, revealed);
	}
	return revealed;
}

export const markRevealed = (scope: string, id: string) => {
	revealedSet(scope).add(id);
}

export const useWasRevealed = (scope: string, id: string | undefined): boolean => (
	useRef(!!id && revealedSet(scope).has(id)).current
);

export const useRevealOnce = (scope: string, id: string | undefined, isLoaded: boolean): boolean => {
	const revealed = revealedSet(scope);
	const wasRevealed = useWasRevealed(scope, id);
	const wasLoadedAtStart = useRef(isLoaded).current;
	const isRevealReady = useRevealDelay(isLoaded);
	const isReady = isLoaded && (wasRevealed || wasLoadedAtStart || isRevealReady);

	useEffect(() => {
		if (isReady && id) revealed.add(id);
	}, [isReady, id, revealed]);

	return isReady;
}