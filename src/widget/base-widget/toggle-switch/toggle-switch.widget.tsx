import clsx from "clsx";
import React from "react";
import toggleSwitchStyles from "./toggle-switch.module.scss";
import { ToggleSwitchWidgetProps } from "@/interfaces/base-widgets.interface";

export const ToggleSwitchWidget = React.memo<ToggleSwitchWidgetProps>(({
	isChecked, onChange, label, isDisabled = false
}) => (
	<button
		type="button"
		role="switch"
		aria-checked={isChecked}
		aria-label={label}
		aria-disabled={isDisabled}
		className={clsx(
			toggleSwitchStyles["toggle-switch-widget"],
			{
				[toggleSwitchStyles["toggle-switch-widget--checked"]]: isChecked,
				[toggleSwitchStyles["toggle-switch-widget--interactive"]]: !isDisabled,
				[toggleSwitchStyles["toggle-switch-widget--disabled"]]: isDisabled
			}
		)}
		onClick={() => {
			if (!isDisabled) onChange(!isChecked);
		}}
	>
		<span className={toggleSwitchStyles["toggle-switch-widget__thumb"]} />
	</button>
));

ToggleSwitchWidget.displayName = "ToggleSwitchWidget";