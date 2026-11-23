import clsx from "clsx";
import React, { useState } from "react";
import checkboxStyles from "./checkbox.module.scss";
import { CheckboxWidgetProps } from "@/interfaces/base-widgets.interface";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const CheckboxWidget = React.memo<CheckboxWidgetProps>(({
	isChecked, onChange, label, text, isDisabled = false
}) => {
	const [isTouched, setIsTouched] = useState(false);

	const box = (
		<button
			type="button"
			role="checkbox"
			aria-checked={isChecked}
			aria-label={label ?? text}
			aria-disabled={isDisabled}
			className={clsx(
				checkboxStyles["checkbox-widget"],
				{
					[checkboxStyles["checkbox-widget--checked"]]: isChecked,
					[checkboxStyles["checkbox-widget--touched"]]: isTouched,
					[checkboxStyles["checkbox-widget--interactive"]]: !isDisabled,
					[checkboxStyles["checkbox-widget--disabled"]]: isDisabled
				}
			)}
			onClick={() => {
				if (isDisabled) return;
				setIsTouched(true);
				onChange(!isChecked);
			}}
		>
			<svg
				width={14}
				height={14}
				viewBox="0 0 24 24"
				fill="none"
				aria-hidden
				className={checkboxStyles["checkbox-widget__icon"]}
			>
				<path
					d="M4 12l5 5L20 6"
					pathLength={1}
					className={checkboxStyles["checkbox-widget__tick"]}
				/>
			</svg>
		</button>
	);

	if (!text) return box;

	return (
		<label
			className={clsx(
				checkboxStyles["checkbox-widget__row"],
				{
					[checkboxStyles["checkbox-widget__row--disabled"]]: isDisabled
				}
			)}
		>
			{box}
			<span
				aria-hidden
				className={checkboxStyles["checkbox-widget__text"]}
			>
				<StyledTextWidget
					size="s14"
					weight="w400"
				>
					{text}
				</StyledTextWidget>
			</span>
		</label>
	);
});

CheckboxWidget.displayName = "CheckboxWidget";