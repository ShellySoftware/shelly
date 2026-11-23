import { useLayoutEffect, useRef, useState } from "react";

export const useSecretReveal = () => {
	const inputRef = useRef<HTMLInputElement | null>(null);
	const caretRef = useRef<[number, number] | null>(null);
	const [isRevealed, setIsRevealed] = useState(false);

	const toggleReveal = () => {
		const input = inputRef.current;
		caretRef.current = input && document.activeElement === input
			? [input.selectionStart ?? 0, input.selectionEnd ?? 0]
			: null;
		setIsRevealed(previous => !previous);
	}

	useLayoutEffect(() => {
		const caret = caretRef.current;
		if (!caret || !inputRef.current) return;
		inputRef.current.setSelectionRange(caret[0], caret[1]);
		caretRef.current = null;
	}, [isRevealed]);

	return { inputRef, isRevealed, toggleReveal };
}
