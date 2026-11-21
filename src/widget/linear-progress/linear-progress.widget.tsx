import clsx from "clsx";
import React from "react";
import linearProgressStyles from "./linear-progress.module.scss";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const LinearProgressWidget = React.memo<{
	value: number;
	variant?: "primary" | "danger";
	label?: string;
	valueText?: string;
	isCaptionHidden?: boolean;
}>(({
	value, variant = "primary", label, valueText, isCaptionHidden = false
}) => {
	const clamped = Math.min(Math.max(value, 0), 100);

	return (
		<div className={linearProgressStyles["linear-progress-widget"]}>
			<div
				role="progressbar"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round(clamped)}
				aria-label={label}
				className={linearProgressStyles["linear-progress-widget__track"]}
			>
				<div
					className={clsx(
						linearProgressStyles["linear-progress-widget__indicator"],
						linearProgressStyles[`linear-progress-widget__indicator--${variant}`]
					)}
					style={{ width: `${clamped}%` }}
				/>
			</div>
			{!isCaptionHidden && (label || valueText) && (
				<div className={linearProgressStyles["linear-progress-widget__caption"]}>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={linearProgressStyles["linear-progress-widget__label"]}
					>
						{label}
					</StyledTextWidget>
					{valueText && (
						<StyledTextWidget
							size="s12"
							weight="w400"
						>
							{valueText}
						</StyledTextWidget>
					)}
				</div>
			)}
		</div>
	);
});

LinearProgressWidget.displayName = "LinearProgressWidget";