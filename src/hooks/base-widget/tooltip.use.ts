import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
	TOOLTIP_ARROW_EDGE_PX, TOOLTIP_ARROW_HEIGHT_PX, TOOLTIP_ARROW_WIDTH_PX, TOOLTIP_BORDER_PX, TOOLTIP_EDGE_PX,
	TOOLTIP_GAP_PX, TOOLTIP_SHOW_DELAY_MS, TooltipPlacement
} from "@/constants/tooltip.constant";
import { isFocusFromTab } from "@/utils/tab-focus.util";

export interface TooltipPosition {
	left: number;
	top: number;
	arrowLeft: number;
	placement: TooltipPlacement;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));
const pointer = { x: -1, y: -1, isStill: false }

if (typeof window !== "undefined") {
	window.addEventListener("pointermove", event => {
		if (event.clientX === pointer.x && event.clientY === pointer.y) return;
		pointer.x = event.clientX;
		pointer.y = event.clientY;
		pointer.isStill = false;
	}, { capture: true, passive: true });
	window.addEventListener("scroll", () => {
		pointer.isStill = true;
	}, { capture: true, passive: true });
}

interface Bounds {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

const SCROLLABLE = /(auto|scroll|overlay)/;
const MIN_VISIBLE_PX = 8;
const FOCUS_SHOW_ATTEMPTS = 10;
const FOCUS_SHOW_RETRY_MS = 16;

interface ShownTooltip {
	hide: () => void;
	refocus: (() => void) | null;
}

let shown: ShownTooltip | null = null;
let covered: ShownTooltip | null = null;

const scrollParentsOf = (element: HTMLElement): HTMLElement[] => {
	const parents: HTMLElement[] = [];
	for (let parent = element.parentElement; parent; parent = parent.parentElement) {
		const style = getComputedStyle(parent);
		if (SCROLLABLE.test(style.overflowY) || SCROLLABLE.test(style.overflowX)) parents.push(parent);
	}
	return parents;
}

const scrollBoundsOf = (parents: HTMLElement[]): Bounds => {
	const bounds = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }
	for (const parent of parents) {
		const rect = parent.getBoundingClientRect();
		bounds.left = Math.max(bounds.left, rect.left);
		bounds.top = Math.max(bounds.top, rect.top);
		bounds.right = Math.min(bounds.right, rect.right);
		bounds.bottom = Math.min(bounds.bottom, rect.bottom);
	}
	return bounds;
}

const visibleRectOf = (element: HTMLElement, parents = scrollParentsOf(element)): DOMRect | null => {
	const rect = element.getBoundingClientRect();
	const bounds = scrollBoundsOf(parents);
	const left = Math.max(rect.left, bounds.left);
	const top = Math.max(rect.top, bounds.top);
	const right = Math.min(rect.right, bounds.right);
	const bottom = Math.min(rect.bottom, bounds.bottom);
	if (right - left < MIN_VISIBLE_PX || bottom - top < MIN_VISIBLE_PX) return null;
	return new DOMRect(left, top, right - left, bottom - top);
}

export const useTooltip = (text: string, anchorSelector?: string) => {
	const anchorRef = useRef<HTMLSpanElement>(null);
	const anchorElementRef = useRef<HTMLElement | null>(null);
	const pointedRef = useRef<HTMLElement | null>(null);
	const [anchorElement, setAnchorElement] = useState<HTMLElement | null>(null);
	const tooltipRef = useRef<HTMLDivElement>(null);
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);
	const [position, setPosition] = useState<TooltipPosition | null>(null);
	const isFocusShownRef = useRef(false);
	const stopWaitingRef = useRef<(() => void) | null>(null);

	const hide = useCallback(() => {
		stopWaitingRef.current?.();
		if (timerRef.current) clearTimeout(timerRef.current);
		timerRef.current = null;
		pointedRef.current = null;
		isFocusShownRef.current = false;
		if (covered?.hide === hide) covered = null;
		if (shown?.hide === hide) {
			shown = null;
			const previous = covered;
			covered = null;
			if (previous && isFocusFromTab()) previous.refocus?.();
		}
		setAnchorRect(null);
	}, []);

	const isFocusKept = (anchor: HTMLElement | null) => (
		isFocusShownRef.current && anchor === anchorElementRef.current && Boolean(anchor?.contains(document.activeElement))
	);

	const showAt = useCallback((anchor: HTMLElement, isFocus = false): boolean => {
		const rect = visibleRectOf(anchor);
		if (!rect) return false;
		if (!isFocus && isFocusKept(anchor)) return true;
		const previous = shown;
		shown = null;
		if (previous && previous.hide !== hide) {
			previous.hide();
			if (previous.refocus) covered = previous;
		}
		shown = {
			hide,
			refocus: isFocus
				? () => {
					if (anchor.contains(document.activeElement)) showAt(anchor, true);
				}
				: null
		}
		isFocusShownRef.current = isFocus;
		anchorElementRef.current = anchor;
		setAnchorElement(anchor);
		setAnchorRect(rect);
		return true;
	}, [hide]);

	const show = useCallback((delay: number, element?: HTMLElement) => {
		if (timerRef.current) clearTimeout(timerRef.current);
		timerRef.current = setTimeout(() => {
			const anchor = element ?? anchorRef.current;
			if (anchor) showAt(anchor);
		}, delay);
	}, [showAt]);

	const showOnFocus = useCallback((element?: HTMLElement) => {
		if (timerRef.current) clearTimeout(timerRef.current);
		const attempt = (left: number) => {
			timerRef.current = setTimeout(() => {
				const anchor = element ?? anchorRef.current;
				if (anchor && !showAt(anchor, true) && left > 1) attempt(left - 1);
			}, left === FOCUS_SHOW_ATTEMPTS ? 0 : FOCUS_SHOW_RETRY_MS);
		}
		attempt(FOCUS_SHOW_ATTEMPTS);
	}, [showAt]);

	const showWhenInView = useCallback((anchor: HTMLElement) => {
		const check = () => {
			if (!anchor.isConnected || !anchor.contains(document.activeElement)) stop();
			else if (visibleRectOf(anchor)) {
				stop();
				showAt(anchor, true);
			}
		}
		const stop = () => {
			window.removeEventListener("scroll", check, { capture: true });
			if (stopWaitingRef.current === stop) stopWaitingRef.current = null;
		}
		window.addEventListener("scroll", check, { capture: true, passive: true });
		stopWaitingRef.current = stop;
	}, [showAt]);

	const delegatedAnchor = (target: EventTarget): HTMLElement | null => {
		if (!anchorSelector || !(target instanceof Element)) return null;
		const anchor = target.closest<HTMLElement>(anchorSelector);
		return anchor && anchorRef.current?.contains(anchor) ? anchor : null;
	}

	useEffect(() => hide, [hide]);

	useEffect(() => {
		const cancelPointed = () => {
			if (!isFocusShownRef.current && (timerRef.current || pointedRef.current)) hide();
		}
		window.addEventListener("scroll", cancelPointed, { capture: true, passive: true });
		return () => window.removeEventListener("scroll", cancelPointed, { capture: true });
	}, [hide]);

	const isShown = anchorRect !== null;
	useEffect(() => {
		if (!isShown) return;

		let frame = 0;
		let last: DOMRect | null = null;
		let parentsAnchor: HTMLElement | null = null;
		let parents: HTMLElement[] = [];
		const follow = () => {
			const anchor = anchorElementRef.current;
			if (anchor && !anchor.isConnected) {
				hide();
				return;
			}
			if (anchor !== parentsAnchor) {
				parentsAnchor = anchor;
				parents = anchor ? scrollParentsOf(anchor) : [];
			}
			const rect = anchor ? visibleRectOf(anchor, parents) : null;
			if (anchor && !rect) {
				const isFocused = isFocusShownRef.current && anchor.contains(document.activeElement);
				hide();
				if (isFocused) showWhenInView(anchor);
				return;
			}
			if (rect && (!last || rect.left !== last.left || rect.top !== last.top || rect.width !== last.width || rect.height !== last.height)) {
				last = rect;
				setAnchorRect(rect);
			}
			frame = requestAnimationFrame(follow);
		}
		const hideOnScroll = () => {
			if (!isFocusShownRef.current) hide();
		}
		follow();
		window.addEventListener("scroll", hideOnScroll, { capture: true, passive: true });
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", hideOnScroll, { capture: true });
		}
	}, [isShown, hide, showWhenInView]);

	useLayoutEffect(() => {
		const tooltip = tooltipRef.current;
		if (!anchorRect || !tooltip) {
			setPosition(null);
			return;
		}
		const { width, height } = tooltip.getBoundingClientRect();
		const distance = TOOLTIP_GAP_PX + TOOLTIP_ARROW_HEIGHT_PX;
		const anchor = anchorElementRef.current;
		const bounds = anchor ? scrollBoundsOf(scrollParentsOf(anchor)) : { top: 0, bottom: window.innerHeight }
		const roomAbove = anchorRect.top - distance - height - (bounds.top + TOOLTIP_EDGE_PX);
		const roomBelow = bounds.bottom - TOOLTIP_EDGE_PX - (anchorRect.bottom + distance + height);
		const placement: TooltipPlacement = roomAbove >= 0 || roomAbove >= roomBelow ? "top" : "bottom";
		const anchorCenter = anchorRect.left + anchorRect.width / 2;
		const left = Math.round(clamp(anchorCenter - width / 2, TOOLTIP_EDGE_PX, window.innerWidth - TOOLTIP_EDGE_PX - width));
		const top = placement === "top"
			? Math.max(TOOLTIP_EDGE_PX, anchorRect.top - distance - height)
			: anchorRect.bottom + distance;
		const arrowLeft = clamp(
			anchorCenter - left - TOOLTIP_ARROW_WIDTH_PX / 2,
			TOOLTIP_ARROW_EDGE_PX,
			width - TOOLTIP_ARROW_EDGE_PX - TOOLTIP_ARROW_WIDTH_PX
		);
		setPosition({ left, top: Math.round(top), arrowLeft: Math.round(arrowLeft) - TOOLTIP_BORDER_PX, placement });
	}, [anchorRect, text]);

	const anchorProps = {
		onPointerEnter: () => {
			if (!anchorSelector && !pointer.isStill) show(TOOLTIP_SHOW_DELAY_MS);
		},
		onPointerMove: (event: React.PointerEvent<HTMLSpanElement>) => {
			if (!anchorSelector || pointer.isStill) return;
			const anchor = delegatedAnchor(event.target);
			if (anchor === pointedRef.current) return;
			if (!anchor) {
				hide();
				return;
			}
			pointedRef.current = anchor;
			if (isShown) showAt(anchor);
			else show(TOOLTIP_SHOW_DELAY_MS, anchor);
		},
		onPointerLeave: () => {
			if (!isFocusKept(anchorElementRef.current)) hide();
			else if (timerRef.current) clearTimeout(timerRef.current);
		},
		onPointerDown: (event: React.PointerEvent<HTMLSpanElement>) => {
			if ((event.target as HTMLElement).closest("[aria-disabled='true']")) return;
			hide();
		},
		onFocus: (event: React.FocusEvent<HTMLSpanElement>) => {
			if (!isFocusFromTab() || !event.target.matches(":focus-visible")) return;
			if (!anchorSelector) showOnFocus();
			else {
				const anchor = delegatedAnchor(event.target);
				if (anchor) showOnFocus(anchor);
			}
		},
		onBlur: hide
	}

	return { anchorRef, tooltipRef, anchorRect, anchorElement, position, anchorProps }
}