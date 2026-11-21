import React, { useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import { useDropdown } from "@/hooks/base-widget/dropdown.use";
import { DropdownMenuEntry, DropdownMenuHandle, DropdownMenuItem } from "@/interfaces/base-widgets.interface";

const isActionItem = (entry: DropdownMenuEntry): entry is DropdownMenuItem => "label" in entry;
const isEnabledItem = (entry: DropdownMenuEntry): entry is DropdownMenuItem => isActionItem(entry) && !entry.disabledHint;

export const useDropdownMenu = (
	items: DropdownMenuEntry[], isFullWidth: boolean, handleRef: React.ForwardedRef<DropdownMenuHandle>
) => {
	const { open, openUpward, menuStyle, ref, menuRef, toggleOpen, openMenu, openAt, close } = useDropdown({
		align: "end",
		matchWidth: isFullWidth
	});
	const menuId = useId();
	const [activeIndex, setActiveIndex] = useState(-1);
	const [isAtPoint, setIsAtPoint] = useState(false);
	const returnFocusRef = useRef<HTMLElement | null>(null);
	const enabledIndexes = items.flatMap((entry, index) => isEnabledItem(entry) ? [index] : []);

	useEffect(() => {
		if (!open) setActiveIndex(-1);
	}, [open]);

	useImperativeHandle(handleRef, () => ({
		openAt: (x: number, y: number, height?: number, isEndAligned?: boolean) => {
			returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
			openAt(x, y, height, isEndAligned);
			setIsAtPoint(true);
		}
	}), [openAt]);

	useEffect(() => {
		if (!isAtPoint) return;
		if (open) {
			menuRef.current?.focus({ preventScroll: true });
			return;
		}

		setIsAtPoint(false);
		const target = returnFocusRef.current;
		returnFocusRef.current = null;
		const active = document.activeElement;
		const isFocusLost = !active || active === document.body || !!menuRef.current?.contains(active);
		if (isFocusLost && target?.isConnected) target.focus({ preventScroll: true });
	}, [open, isAtPoint, menuRef]);

	const runItem = (item: DropdownMenuItem) => {
		if (!item.isKeptOpen) close();
		item.onClick();
	}

	const moveActive = (direction: 1 | -1) => {
		if (enabledIndexes.length === 0) return;
		const position = enabledIndexes.indexOf(activeIndex);
		if (position === -1) {
			setActiveIndex(direction === 1 ? enabledIndexes[0] : enabledIndexes[enabledIndexes.length - 1]);
			return;
		}
		const next = Math.min(Math.max(position + direction, 0), enabledIndexes.length - 1);
		setActiveIndex(enabledIndexes[next]);
	}

	const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
		if (!open) {
			if (event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();
				openMenu();
				setActiveIndex(event.key === "ArrowDown" ? enabledIndexes[0] ?? -1 : enabledIndexes.at(-1) ?? -1);
			}
			return;
		}

		switch (event.key) {
			case "ArrowDown":
				event.preventDefault();
				moveActive(1);
				break;
			case "ArrowUp":
				event.preventDefault();
				moveActive(-1);
				break;
			case "Home":
				event.preventDefault();
				setActiveIndex(enabledIndexes[0] ?? -1);
				break;
			case "End":
				event.preventDefault();
				setActiveIndex(enabledIndexes.at(-1) ?? -1);
				break;
			case "Enter":
			case " ": {
				const entry = items[activeIndex];
				if (!entry || !isEnabledItem(entry)) return;
				event.preventDefault();
				runItem(entry);
				break;
			}
			case "Tab":
				close();
				break;
		}
	}

	return {
		open, openUpward, menuStyle, ref, menuRef, menuId, activeIndex, isAtPoint,
		setActiveIndex, toggleOpen, runItem, handleKeyDown
	}
}