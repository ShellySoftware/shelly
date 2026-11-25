import React, { useCallback, useRef, useState } from "react";

const read = (key: string, fallback: number): number => {
	try {
		const value = Number(localStorage.getItem(key));
		return Number.isFinite(value) && value > 0 ? value : fallback;
	} catch {
		return fallback;
	}
}

const write = (key: string, value: number) => {
	try {
		localStorage.setItem(key, String(Math.round(value)));
	} catch {
		return;
	}
}

export const useStoredFlag = (key: string, fallback: boolean): [boolean, (value: boolean) => void] => {
	const [value, setValue] = useState(() => {
		try {
			const stored = localStorage.getItem(key);
			return stored === null ? fallback : stored === "1";
		} catch {
			return fallback;
		}
	});

	const set = (next: boolean) => {
		setValue(next);
		try {
			localStorage.setItem(key, next ? "1" : "0");
		} catch {
			return;
		}
	}

	return [value, set];
}

export const usePanelWidth = (key: string, fallback: number, min: number, max: number, maxShare: number) => {
	const [width, setWidth] = useState(() => read(key, fallback));
	const [isDragging, setIsDragging] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);

	const clamp = useCallback((value: number) => {
		const total = containerRef.current?.getBoundingClientRect().width ?? Infinity;
		return Math.round(Math.min(Math.max(value, min), max, total * maxShare));
	}, [min, max, maxShare]);

	const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
		if (event.button !== 0) return;
		event.preventDefault();
		const handle = event.currentTarget;
		const left = containerRef.current?.getBoundingClientRect().left ?? 0;
		handle.setPointerCapture(event.pointerId);
		setIsDragging(true);
		const move = (moved: PointerEvent) => setWidth(clamp(moved.clientX - left));
		const stop = () => {
			handle.removeEventListener("pointermove", move);
			handle.removeEventListener("pointerup", stop);
			handle.removeEventListener("pointercancel", stop);
			setIsDragging(false);
			setWidth(current => {
				write(key, current);
				return current;
			});
		}
		handle.addEventListener("pointermove", move);
		handle.addEventListener("pointerup", stop);
		handle.addEventListener("pointercancel", stop);
	}

	const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
		if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
		event.preventDefault();
		setWidth(current => {
			const next = clamp(current + (event.key === "ArrowRight" ? 16 : -16));
			write(key, next);
			return next;
		});
	}

	const reset = () => {
		write(key, fallback);
		setWidth(fallback);
	}

	return { width, isDragging, containerRef, handleProps: { onPointerDown, onKeyDown, onDoubleClick: reset } };
}