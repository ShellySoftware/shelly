import { useCallback, useRef } from "react";

const centerChildren = (container: HTMLElement, isHorizontal: boolean) => {
	const style = getComputedStyle(container);
	const height = container.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
	const width = container.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
	if (isHorizontal) container.style.justifyContent = "flex-start";

	for (const child of Array.from(container.children) as HTMLElement[]) {
		child.style.alignSelf = "flex-start";
		child.style.marginTop = `${Math.max(0, Math.floor((height - child.offsetHeight) / 2))}px`;
		if (!isHorizontal) continue;
		child.style.marginLeft = `${Math.max(0, Math.floor((width - child.offsetWidth) / 2))}px`;
		child.style.marginRight = "0";
	}
}

export const useWholePixelCenter = <T extends HTMLElement>(isHorizontal = false) => {
	const cleanup = useRef<(() => void) | null>(null);

	const ref = useCallback((container: T | null) => {
		cleanup.current?.();
		cleanup.current = null;
		if (!container) return;

		const center = () => centerChildren(container, isHorizontal);
		const resizeObserver = new ResizeObserver(center);
		const observe = () => {
			resizeObserver.observe(container);
			for (const child of Array.from(container.children)) resizeObserver.observe(child);
		}
		const mutationObserver = new MutationObserver(() => {
			observe();
			center();
		});

		center();
		observe();
		mutationObserver.observe(container, { childList: true });
		cleanup.current = () => {
			resizeObserver.disconnect();
			mutationObserver.disconnect();
		}
	}, [isHorizontal]);

	return { ref }
}