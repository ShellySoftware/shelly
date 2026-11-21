import { useLayoutEffect, useRef } from "react";

export const useWholePixelWidth = <T extends HTMLElement>(content: unknown) => {
	const ref = useRef<T>(null);

	useLayoutEffect(() => {
		let isActive = true;

		const measure = () => {
			const element = ref.current;
			if (!element || !isActive) return;
			element.style.width = "";
			element.style.flexShrink = "0";
			const naturalWidth = parseFloat(getComputedStyle(element).width);
			element.style.flexShrink = "";
			if (Number.isNaN(naturalWidth)) return;
			element.style.width = `${Math.ceil(naturalWidth / 2) * 2}px`;
		}

		measure();
		void document.fonts.ready.then(measure);
		return () => {
			isActive = false;
		}
	}, [content]);

	return { ref }
}