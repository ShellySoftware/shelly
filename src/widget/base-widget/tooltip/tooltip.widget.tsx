import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import React, { PropsWithChildren } from "react";
import { createPortal } from "react-dom";
import tooltipStyles from "./tooltip.module.scss";
import { useTooltip } from "@/hooks/base-widget/tooltip.use";
import {
	TOOLTIP_ARROW_HEIGHT_PX, TOOLTIP_ARROW_TIP_ROUND_PX, TOOLTIP_ARROW_WIDTH_PX, TOOLTIP_BORDER_PX, TOOLTIP_SLIDE_PX,
	TooltipPlacement
} from "@/constants/tooltip.constant";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

const ARROW_TIP_Y = TOOLTIP_ARROW_HEIGHT_PX + TOOLTIP_BORDER_PX;
const ARROW_MID_X = TOOLTIP_ARROW_WIDTH_PX / 2;

const ARROW_TIP_ROUND_X = TOOLTIP_ARROW_TIP_ROUND_PX;
const ARROW_TIP_ROUND_Y = TOOLTIP_ARROW_TIP_ROUND_PX * ARROW_TIP_Y / ARROW_MID_X;

const buildArrowPath = (baseY: number, isClosed: boolean, isFlipped: boolean) => {
	const y = (value: number) => isFlipped ? ARROW_TIP_Y - value : value;
	const tipBack = ARROW_TIP_Y - ARROW_TIP_ROUND_Y;
	const path = [
		`M0 ${y(baseY)}`,
		`L${ARROW_MID_X - ARROW_TIP_ROUND_X} ${y(tipBack)}`,
		`Q${ARROW_MID_X} ${y(ARROW_TIP_Y)} ${ARROW_MID_X + ARROW_TIP_ROUND_X} ${y(tipBack)}`,
		`L${TOOLTIP_ARROW_WIDTH_PX} ${y(baseY)}`
	].join(" ");
	return isClosed ? `${path} Z` : path;
}

const ARROW_PATHS: Record<TooltipPlacement, { fill: string; stroke: string }> = {
	top: {
		fill: buildArrowPath(0, true, false),
		stroke: buildArrowPath(TOOLTIP_BORDER_PX / 2, false, false)
	},
	bottom: {
		fill: buildArrowPath(0, true, true),
		stroke: buildArrowPath(TOOLTIP_BORDER_PX / 2, false, true)
	}
}

type TooltipProps = PropsWithChildren<{
	text: string;
	shortcut?: string;
	className?: string;
	anchorSelector?: string;
	textOf?: (anchor: HTMLElement) => string;
	tone?: "default" | "pill";
}>

const Tooltip = ({ text, shortcut, className, anchorSelector, textOf, tone = "default", children }: TooltipProps) => {
	const { anchorRef, tooltipRef, anchorRect, anchorElement, position, anchorProps } = useTooltip(text, anchorSelector);
	const shownText = textOf && anchorElement ? textOf(anchorElement) : text;
	const reduceMotion = useReducedMotion();

	const slideFrom = position?.placement === "bottom" ? -TOOLTIP_SLIDE_PX : TOOLTIP_SLIDE_PX;
	const offset = reduceMotion ? 0 : slideFrom;

	return (
		<span
			ref={anchorRef}
			className={clsx(
				tooltipStyles["tooltip-widget__anchor"],
				className
			)}
			{...anchorProps}
		>
			{children}
			{createPortal(
				<AnimatePresence>
					{anchorRect && shownText && (
						<motion.div
							ref={tooltipRef}
							role="tooltip"
							className={clsx(
								tooltipStyles["tooltip-widget"],
								{
									[tooltipStyles["tooltip-widget--pill"]]: tone === "pill"
								}
							)}
							style={position
								? { left: position.left, top: position.top }
								: { left: 0, top: 0, visibility: "hidden" }}
							initial={{ opacity: 0, y: offset }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, transition: { duration: 0.1 } }}
							transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
						>
							<StyledTextWidget
								size={tone === "pill" ? "s12" : "s14"}
								weight="w500"
							>
								{shownText}
							</StyledTextWidget>
							{shortcut && (
								<kbd className={tooltipStyles["tooltip-widget__shortcut"]}>
									<StyledTextWidget
										size="s12"
										weight="w600"
									>
										{shortcut}
									</StyledTextWidget>
								</kbd>
							)}
							{position && (
								<svg
									width={TOOLTIP_ARROW_WIDTH_PX}
									height={TOOLTIP_ARROW_HEIGHT_PX + TOOLTIP_BORDER_PX}
									viewBox={`0 0 ${TOOLTIP_ARROW_WIDTH_PX} ${TOOLTIP_ARROW_HEIGHT_PX + TOOLTIP_BORDER_PX}`}
									className={clsx(
										tooltipStyles["tooltip-widget__arrow"],
										{
											[tooltipStyles["tooltip-widget__arrow--down"]]: position.placement === "top",
											[tooltipStyles["tooltip-widget__arrow--up"]]: position.placement === "bottom"
										}
									)}
									style={{ left: position.arrowLeft }}
								>
									<path
										className={tooltipStyles["tooltip-widget__arrow-fill"]}
										d={ARROW_PATHS[position.placement].fill}
									/>
									<path
										className={tooltipStyles["tooltip-widget__arrow-stroke"]}
										d={ARROW_PATHS[position.placement].stroke}
									/>
								</svg>
							)}
						</motion.div>
					)}
				</AnimatePresence>,
				document.body
			)}
		</span>
	);
}

export const TooltipWidget = ({ text, ...props }: Omit<TooltipProps, "text"> & { text: string | null }) => (
	text === null ? <>{props.children}</> : <Tooltip text={text} {...props} />
);