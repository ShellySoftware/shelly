import { useLayoutEffect, useRef } from "react";

const evenPixels = (width: number): string => `${Math.ceil(width / 2) * 2}px`;

const isLeaving = (item: Element): boolean => getComputedStyle(item).position === "absolute";

const naturalWidthOf = (element: HTMLElement, isMeasuredByChild: boolean): number => {
	const child = element.firstElementChild;
	if (isMeasuredByChild && child instanceof HTMLElement) {
		const items = [...child.children].filter(item => !isLeaving(item));
		return items.length > 0 ? Math.max(...items.map(item => item.getBoundingClientRect().width)) : child.getBoundingClientRect().width;
	}
	element.style.width = "";
	element.style.flexShrink = "0";
	const width = parseFloat(getComputedStyle(element).width);
	element.style.flexShrink = "";
	return width;
}

export const useWholePixelWidth = <T extends HTMLElement>(content: unknown, isMeasuredByChild = false) => {
	const ref = useRef<T>(null);

	useLayoutEffect(() => {
		let isActive = true;

		const measure = () => {
			const element = ref.current;
			if (!element || !isActive) return;
			const previous = element.style.width;
			const naturalWidth = naturalWidthOf(element, isMeasuredByChild);
			if (Number.isNaN(naturalWidth)) {
				element.style.width = previous;
				return;
			}
			const next = evenPixels(naturalWidth);
			if (next === previous) {
				element.style.width = previous;
				return;
			}
			const hasLeaving = isMeasuredByChild && [...(element.firstElementChild?.children ?? [])].some(isLeaving);
			if (hasLeaving && parseFloat(next) < parseFloat(previous)) return;
			if (previous && !isMeasuredByChild) {
				element.style.width = previous;
				void element.offsetWidth;
			}
			element.style.width = next;
		}

		measure();
		void document.fonts.ready.then(measure);
		const child = isMeasuredByChild ? ref.current?.firstElementChild : null;
		const observer = child ? new ResizeObserver(measure) : null;
		const mutations = child ? new MutationObserver(measure) : null;
		if (child) {
			observer?.observe(child);
			mutations?.observe(child, { childList: true });
		}
		return () => {
			isActive = false;
			observer?.disconnect();
			mutations?.disconnect();
		}
	}, [content, isMeasuredByChild]);

	return { ref }
}