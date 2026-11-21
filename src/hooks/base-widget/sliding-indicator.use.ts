import { Transition, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";

const SLIDE: Transition = { duration: 0.25, ease: "easeOut" }
const INSTANT: Transition = { duration: 0 }

export const useSlidingIndicator = <TContainer extends HTMLElement, TItem extends HTMLElement>(activeIndex: number, count: number) => {
	const containerRef = useRef<TContainer>(null);
	const itemsRef = useRef<(TItem | null)[]>([]);
	const [place, setPlace] = useState<{ x: number; width: number; isAnimated: boolean } | null>(null);
	const reduceMotion = useReducedMotion();
	const lastIndexRef = useRef(activeIndex);

	useLayoutEffect(() => {
		const container = containerRef.current;
		if (!container) return;
		const measure = (isAnimated: boolean) => {
			const item = itemsRef.current[activeIndex];
			if (!item) {
				setPlace(null);
				return;
			}
			const box = container.getBoundingClientRect();
			const rect = item.getBoundingClientRect();
			const scale = container.offsetWidth > 0 ? box.width / container.offsetWidth : 1;
			setPlace({ x: (rect.left - box.left) / scale - container.clientLeft, width: rect.width / scale, isAnimated });
		}
		measure(lastIndexRef.current !== activeIndex);
		lastIndexRef.current = activeIndex;
		const observer = new ResizeObserver(() => measure(false));
		observer.observe(container);
		itemsRef.current.forEach(item => item && observer.observe(item));
		return () => observer.disconnect();
	}, [activeIndex, count]);

	return {
		containerRef,
		itemsRef,
		indicator: place && { x: place.x, width: place.width },
		transition: place?.isAnimated && !reduceMotion ? SLIDE : INSTANT
	}
}