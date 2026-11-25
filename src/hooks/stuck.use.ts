import { useEffect, useRef, useState } from "react";

const scrollerOf = (element: HTMLElement | null): HTMLElement | null => {
	let current = element?.parentElement ?? null;
	while (current && !/(auto|scroll)/.test(getComputedStyle(current).overflowY)) current = current.parentElement;
	return current;
}

export const useStuck = <T extends HTMLElement>(threshold: number) => {
	const ref = useRef<T>(null);
	const [isStuck, setIsStuck] = useState(false);

	useEffect(() => {
		const scroller = scrollerOf(ref.current);
		if (!scroller) return;
		const update = () => setIsStuck(scroller.scrollTop > threshold);
		update();
		scroller.addEventListener("scroll", update, { passive: true });
		return () => scroller.removeEventListener("scroll", update);
	}, [threshold]);

	return { ref, isStuck };
}