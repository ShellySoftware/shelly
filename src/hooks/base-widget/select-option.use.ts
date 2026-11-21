import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { useDropdown } from "@/hooks/base-widget/dropdown.use";
import { SelectOptionWidgetProps } from "@/interfaces/base-widgets.interface";

export const useSelectOption = ({
	options, value, onChange, isIconOnlyTrigger = false, isDisabled = false
}: Pick<SelectOptionWidgetProps, "options" | "value" | "onChange" | "isIconOnlyTrigger" | "isDisabled">) => {
	const { open, openUpward, menuStyle, ref, menuRef, toggleOpen, openMenu, close } = useDropdown({
		align: isIconOnlyTrigger ? "end" : "start",
		matchWidth: !isIconOnlyTrigger
	});
	const listId = useId();
	const [activeIndex, setActiveIndex] = useState(-1);
	const changeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const selectedIndex = options.findIndex(option => option.value === value);
	const selectedOption = options[selectedIndex];

	useEffect(() => () => {
		if (changeTimeoutRef.current) clearTimeout(changeTimeoutRef.current);
	}, []);

	useEffect(() => {
		if (!open) return;
		setActiveIndex(Math.max(selectedIndex, 0));
		const selected = menuRef.current?.querySelector<HTMLElement>("[aria-selected='true']");
		selected?.scrollIntoView({ block: "nearest" });
	}, [open, selectedIndex, menuRef]);

	const selectOption = useCallback((optionValue: string) => {
		close();
		if (changeTimeoutRef.current) clearTimeout(changeTimeoutRef.current);
		changeTimeoutRef.current = null;
		if (optionValue === value) return;
		changeTimeoutRef.current = setTimeout(() => onChange(optionValue), 200);
	}, [close, onChange, value]);

	const moveActive = (index: number) => {
		const next = Math.min(Math.max(index, 0), options.length - 1);
		setActiveIndex(next);
		menuRef.current?.querySelector<HTMLElement>(`[data-index='${next}']`)?.scrollIntoView({ block: "nearest" });
	}

	const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
		if (isDisabled) return;

		if (!open) {
			if (event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();
				openMenu();
			}
			return;
		}

		switch (event.key) {
			case "ArrowDown":
				event.preventDefault();
				moveActive(activeIndex + 1);
				break;
			case "ArrowUp":
				event.preventDefault();
				moveActive(activeIndex - 1);
				break;
			case "Home":
				event.preventDefault();
				moveActive(0);
				break;
			case "End":
				event.preventDefault();
				moveActive(options.length - 1);
				break;
			case "Enter":
			case " ":
				event.preventDefault();
				if (options[activeIndex]) selectOption(options[activeIndex].value);
				break;
			case "Tab":
				close();
				break;
		}
	}

	return {
		open, openUpward, menuStyle, ref, menuRef, listId, activeIndex, selectedOption,
		setActiveIndex, toggleOpen, selectOption, handleKeyDown
	}
}