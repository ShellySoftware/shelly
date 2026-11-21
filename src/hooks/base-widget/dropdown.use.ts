import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useEscapeToClose } from "@/hooks/base-widget/escape-layer.use";
import { useLatest } from "@/hooks/latest.use";
import { DropdownMenuStyle } from "@/interfaces/base-widgets.interface";

const EDGE_PX = 8;
const INITIAL_MENU_STYLE: DropdownMenuStyle = { position: "fixed", top: -9999, left: -9999 }
const MENU_OPEN_ATTRIBUTE = "data-menu-open";

let openMenuCount = 0;

const useBlockPageWhileOpen = (open: boolean) => {
	useEffect(() => {
		if (!open) return;
		openMenuCount += 1;
		document.documentElement.setAttribute(MENU_OPEN_ATTRIBUTE, "");
		return () => {
			openMenuCount -= 1;
			if (openMenuCount === 0) document.documentElement.removeAttribute(MENU_OPEN_ATTRIBUTE);
		}
	}, [open]);
}

const useClickOutside = (
	refs: React.RefObject<HTMLElement | null>[], callback: () => void, enabled = true, excludeSelector?: string
) => {
	const refsRef = useLatest(refs);
	const callbackRef = useLatest(callback);

	useEffect(() => {
		if (!enabled) return;

		let mousedownTarget: Node | null = null;
		const handleMouseDown = (event: MouseEvent) => {
			mousedownTarget = event.target as Node;
		}

		const handleClickOutside = (event: MouseEvent) => {
			const refs = refsRef.current;
			const mousedownWasInside = !!mousedownTarget
				&& refs.some(ref => ref.current && ref.current.contains(mousedownTarget));
			if (mousedownWasInside) return;

			const target = event.target as Node;
			const isInside = refs.some(ref => ref.current && ref.current.contains(target));
			if (isInside) return;

			if (target instanceof Element) {
				if (target.closest("[data-title-window]")) return;
				if (excludeSelector && target.closest(excludeSelector)) return;

				const modalAncestor = target.closest("[data-modal-overlay]");
				if (modalAncestor) {
					const isOwnModal = refs.some(ref => ref.current && modalAncestor.contains(ref.current));
					if (!isOwnModal) return;
				}
			}

			event.stopPropagation();
			event.preventDefault();
			callbackRef.current();
		}

		const handleContextMenuOutside = (event: MouseEvent) => {
			const target = event.target as Node;
			if (refsRef.current.some(ref => ref.current && ref.current.contains(target))) return;
			callbackRef.current();
		}

		document.addEventListener("mousedown", handleMouseDown, { capture: true });
		document.addEventListener("click", handleClickOutside, { capture: true });
		document.addEventListener("contextmenu", handleContextMenuOutside, { capture: true });
		return () => {
			document.removeEventListener("mousedown", handleMouseDown, { capture: true });
			document.removeEventListener("click", handleClickOutside, { capture: true });
			document.removeEventListener("contextmenu", handleContextMenuOutside, { capture: true });
		}
	}, [enabled, excludeSelector]);
}

export interface DropdownOptions {
	align?: "start" | "end";
	matchWidth?: boolean;
}

export const useDropdown = ({ align = "start", matchWidth = true }: DropdownOptions = {}) => {
	const [open, setOpen] = useState(false);
	const [openUpward, setOpenUpward] = useState(false);
	const [menuStyle, setMenuStyle] = useState<DropdownMenuStyle>(INITIAL_MENU_STYLE);
	const ref = useRef<HTMLDivElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);
	const pointRef = useRef<{ x: number; top: number; bottom: number; isEndAligned: boolean } | null>(null);

	const close = useCallback(() => setOpen(false), []);
	useClickOutside([ref, menuRef], close, open);
	useEscapeToClose(open, close, "overlay");
	useBlockPageWhileOpen(open);

	const updatePosition = useCallback(() => {
		const point = pointRef.current;
		const rect = point
			? { left: point.x, right: point.x, top: point.top, bottom: point.bottom, width: 0 }
			: ref.current?.getBoundingClientRect();
		if (!rect) return;
		const gap = point ? 0 : 8;
		const menuRect = menuRef.current?.getBoundingClientRect();
		const menuHeight = menuRect?.height ?? 0;
		const spaceBelow = window.innerHeight - rect.bottom - gap - EDGE_PX;
		const spaceAbove = rect.top - gap - EDGE_PX;
		const upward = menuHeight > spaceBelow && spaceAbove > spaceBelow;
		const width = matchWidth ? Math.round(rect.width) : Math.round(menuRect?.width ?? 0);
		const isEndAligned = point ? point.isEndAligned : align === "end";
		const preferredLeft = isEndAligned ? rect.right - width : rect.left;
		const left = Math.round(Math.min(Math.max(preferredLeft, EDGE_PX), window.innerWidth - EDGE_PX - width));

		setOpenUpward(upward);
		setMenuStyle({
			position: "fixed",
			...(isEndAligned && !matchWidth ? { right: Math.round(window.innerWidth - left - width) } : { left }),
			...(matchWidth && { width }),
			...(upward
				? { bottom: Math.round(window.innerHeight - rect.top + gap) }
				: { top: Math.round(rect.bottom + gap) })
		});
	}, [align, matchWidth]);

	const showMenu = useCallback(() => {
		const menu = menuRef.current;
		if (menu) menu.style.transition = "none";
		flushSync(updatePosition);
		if (menu) {
			menu.getBoundingClientRect();
			menu.style.transition = "";
		}
		setOpen(true);
	}, [updatePosition]);

	const openMenu = useCallback(() => {
		pointRef.current = null;
		showMenu();
	}, [showMenu]);

	const openAt = useCallback((x: number, y: number, height = 0, isEndAligned = false) => {
		pointRef.current = { x, top: y, bottom: y + height, isEndAligned }
		showMenu();
	}, [showMenu]);

	const toggleOpen = useCallback(() => {
		if (open) {
			close();
			return;
		}
		openMenu();
	}, [open, close, openMenu]);

	useEffect(() => {
		if (!open) return;

		const handleReposition = () => updatePosition();
		const observer = new ResizeObserver(() => flushSync(updatePosition));
		if (ref.current) observer.observe(ref.current);
		if (menuRef.current) observer.observe(menuRef.current);
		window.addEventListener("resize", handleReposition);
		window.addEventListener("scroll", handleReposition, true);
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", handleReposition);
			window.removeEventListener("scroll", handleReposition, true);
		}
	}, [open, updatePosition]);

	return { open, openUpward, menuStyle, ref, menuRef, toggleOpen, openMenu, openAt, close }
}