import clsx from "clsx";
import { motion } from "framer-motion";
import React from "react";
import segmentedControlStyles from "./segmented-control.module.scss";
import { useSlidingIndicator } from "@/hooks/base-widget/sliding-indicator.use";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";
import { TooltipWidget } from "@/widget/base-widget/tooltip/tooltip.widget";

export interface SegmentedOption<TValue extends string> {
	value: TValue;
	label: string;
	badge?: number;
	disabledHint?: string;
}

function SegmentedControlBase<TValue extends string>({ options, value, label, size = "standard", onChange }: {
	options: SegmentedOption<TValue>[];
	value: TValue;
	label: string;
	size?: "standard" | "small";
	onChange: (value: TValue) => void;
}) {
	const activeIndex = options.findIndex(option => option.value === value);
	const { containerRef, itemsRef: buttonsRef, indicator, transition } = useSlidingIndicator<HTMLDivElement, HTMLButtonElement>(activeIndex, options.length);

	const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
		const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1
			: event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
		if (!step) return;

		event.preventDefault();
		const enabled = options.map((option, optionIndex) => ({ option, optionIndex })).filter(({ option }) => !option.disabledHint);
		const position = enabled.findIndex(({ optionIndex }) => optionIndex === index);
		const next = enabled[(position + step + enabled.length) % enabled.length];
		if (!next) return;
		onChange(next.option.value);
		buttonsRef.current[next.optionIndex]?.focus();
	}

	return (
		<div
			ref={containerRef}
			role="radiogroup"
			aria-label={label}
			className={clsx(
				segmentedControlStyles["segmented-control-widget"],
				{
					[segmentedControlStyles["segmented-control-widget--small"]]: size === "small"
				}
			)}
		>
			{indicator && (
				<motion.span
					aria-hidden
					className={segmentedControlStyles["segmented-control-widget__indicator"]}
					initial={false}
					animate={indicator}
					transition={transition}
				/>
			)}
			{options.map((option, index) => {
				const isActive = option.value === value;

				const button = (
					<button
						key={option.value}
						ref={element => {
							buttonsRef.current[index] = element;
						}}
						type="button"
						role="radio"
						aria-checked={isActive}
						tabIndex={isActive ? 0 : -1}
						disabled={!!option.disabledHint}
						className={clsx(
							segmentedControlStyles["segmented-control-widget__option"],
							{
								[segmentedControlStyles["segmented-control-widget__option--active"]]: isActive
							}
						)}
						onClick={() => onChange(option.value)}
						onKeyDown={event => handleKeyDown(event, index)}
					>
						<StyledTextWidget
							size={size === "small" ? "s12" : "s14"}
							weight="w600"
							className={segmentedControlStyles["segmented-control-widget__label"]}
						>
							{option.label}
							{!!option.badge && <span className={segmentedControlStyles["segmented-control-widget__badge"]}>{option.badge > 99 ? "99+" : option.badge}</span>}
						</StyledTextWidget>
					</button>
				);

				return option.disabledHint ? (
					<TooltipWidget
						key={option.value}
						text={option.disabledHint}
						className={segmentedControlStyles["segmented-control-widget__hint"]}
					>
						{button}
					</TooltipWidget>
				) : button;
			})}
		</div>
	);
}

const SegmentedControlMemo = React.memo(SegmentedControlBase);
SegmentedControlMemo.displayName = "SegmentedControlWidget";

export const SegmentedControlWidget = SegmentedControlMemo as unknown as typeof SegmentedControlBase;