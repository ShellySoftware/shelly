import React, { useEffect, useRef, useState } from "react";

export const useVerificationCode = (
	length: number,
	name: string,
	value: string,
	onChange: (event: React.ChangeEvent<HTMLInputElement>) => void
) => {
	const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
	const [digits, setDigits] = useState<string[]>(() => Array.from({ length }, (_, i) => value[i] ?? ""));

	useEffect(() => {
		if (value === "") {
			setDigits((prev) => (prev.some(Boolean) ? Array(length).fill("") : prev));
		}
	}, [value, length]);

	const emitChange = (nextDigits: string[]) => {
		setDigits(nextDigits);
		onChange({
			target: { name, value: nextDigits.join("") }
		} as React.ChangeEvent<HTMLInputElement>);
	}

	const focusAndSelect = (index: number) => {
		const el = inputRefs.current[index];
		if (!el) return;
		el.focus();
		el.select();
	}

	const handleDigitChange = (index: number) => (
		event: React.ChangeEvent<HTMLInputElement>
	) => {
		const raw = event.target.value.replace(/\D/g, "");
		const next = digits.slice();

		if (!raw) {
			next[index] = "";
			emitChange(next);
			return;
		}

		const inserted = digits[index] && raw.length > 1 ? raw.replace(digits[index], "") : raw;
		const typed = inserted.slice(0, length - index).split("");
		next.splice(index, typed.length, ...typed);
		emitChange(next);

		const nextIndex = index + typed.length;
		if (nextIndex < length) focusAndSelect(nextIndex);
		else if (typed.length > 1) focusAndSelect(length - 1);
	}

	const handleKeyDown = (index: number) => (
		event: React.KeyboardEvent<HTMLInputElement>
	) => {
		if (event.key === "Backspace") {
			event.preventDefault();

			if (digits[index]) {
				const next = digits.slice();
				next[index] = "";
				emitChange(next);
			} else if (index > 0) {
				focusAndSelect(index - 1);
			}
			return;
		}

		if (event.key === "ArrowLeft" && index > 0) {
			event.preventDefault();
			focusAndSelect(index - 1);
		} else if (event.key === "ArrowRight" && index < length - 1) {
			event.preventDefault();
			focusAndSelect(index + 1);
		}
	}

	const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
		const raw = event.clipboardData.getData("text").replace(/\D/g, "");
		if (!raw) return;
		event.preventDefault();

		const next = raw.slice(0, length).split("");
		while (next.length < length) next.push("");
		emitChange(next);

		focusAndSelect(Math.min(raw.length, length - 1));
	}

	return { digits, inputRefs, handleDigitChange, handleKeyDown, handlePaste }
}