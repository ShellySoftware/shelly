import { FocusEvent, useEffect, useLayoutEffect, useRef, useState } from "react";

const ERROR_MESSAGE_DELAY_MS = 200;

export const useFocus = <TElement extends HTMLElement = HTMLInputElement>(
	onFocus?: (event: FocusEvent<TElement>) => void,
	onBlur?: (event: FocusEvent<TElement>) => void
) => {
	const [isFocused, setIsFocused] = useState(false);

	const handleFocus = (event: FocusEvent<TElement>) => {
		setIsFocused(true);
		onFocus?.(event);
	}

	const handleBlur = (event: FocusEvent<TElement>) => {
		setIsFocused(false);
		onBlur?.(event);
	}

	return { isFocused, handleFocus, handleBlur }
}

export const useInputErrorMessage = (isError?: boolean, errorMessage?: string) => {
	const [visible, setVisible] = useState(false);
	const [internalMessage, setInternalMessage] = useState("");
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		if (timerRef.current) clearTimeout(timerRef.current);

		if (isError && errorMessage) {
			timerRef.current = setTimeout(() => {
				setInternalMessage(errorMessage);
				setVisible(true);
			}, ERROR_MESSAGE_DELAY_MS);
		} else {
			setVisible(false);
			timerRef.current = setTimeout(() => setInternalMessage(""), ERROR_MESSAGE_DELAY_MS);
		}

		return () => {
			if (timerRef.current) clearTimeout(timerRef.current);
		}
	}, [isError, errorMessage]);

	return { visible, internalMessage }
}

export const useAutoHeight = (value: string, maxHeight: number) => {
	const ref = useRef<HTMLTextAreaElement>(null);

	useLayoutEffect(() => {
		const area = ref.current;
		if (!area) return;
		const fit = () => {
			area.style.height = "auto";
			const height = Math.min(area.scrollHeight + area.offsetHeight - area.clientHeight, maxHeight);
			area.style.height = `${height}px`;
			area.style.overflowY = height >= maxHeight ? "auto" : "hidden";
		}
		fit();
		let width = area.clientWidth;
		const observer = new ResizeObserver(() => {
			if (area.clientWidth === width) return;
			width = area.clientWidth;
			fit();
		});
		observer.observe(area);
		return () => observer.disconnect();
	}, [value, maxHeight]);

	return ref;
}