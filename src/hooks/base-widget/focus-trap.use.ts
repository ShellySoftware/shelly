import { useEffect } from "react";

const FOCUSABLE_SELECTOR = [
	"a[href]",
	"button:not([disabled])",
	"input:not([disabled]):not([type=hidden])",
	"select:not([disabled])",
	"textarea:not([disabled])",
	"[tabindex]:not([tabindex='-1'])"
].join(",");

let trapStack: symbol[] = [];

const focusableIn = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
	.filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0);

export const useFocusTrap = (open: boolean, containerRef: React.RefObject<HTMLElement | null>) => {
	useEffect(() => {
		if (!open) return;

		const token = Symbol();
		trapStack.push(token);
		const trapContainer = containerRef.current;
		const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		trapContainer?.focus({ preventScroll: true });

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Tab") return;
			if (trapStack[trapStack.length - 1] !== token) return;

			const container = containerRef.current;
			if (!container) return;

			const focusable = focusableIn(container);
			if (focusable.length === 0) {
				event.preventDefault();
				container.focus({ preventScroll: true });
				return;
			}

			const first = focusable[0];
			const last = focusable[focusable.length - 1];
			const active = document.activeElement;
			const isInside = active instanceof Node && container.contains(active) && active !== container;

			if (!isInside) {
				event.preventDefault();
				(event.shiftKey ? last : first).focus();
				return;
			}

			if (event.shiftKey && active === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && active === last) {
				event.preventDefault();
				first.focus();
			}
		}

		document.addEventListener("keydown", handleKeyDown, { capture: true });
		return () => {
			document.removeEventListener("keydown", handleKeyDown, { capture: true });
			trapStack = trapStack.filter(existing => existing !== token);

			const active = document.activeElement;
			const isFocusLost = !active || active === document.body || !!trapContainer?.contains(active);
			if (isFocusLost && previouslyFocused?.isConnected) previouslyFocused.focus({ preventScroll: true });
		}
	}, [open, containerRef]);
}