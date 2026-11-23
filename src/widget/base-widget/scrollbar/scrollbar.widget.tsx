import clsx from "clsx";
import React from "react";
import scrollbarStyles from "./scrollbar.module.scss";

export const SCROLL_CONTAINER_ATTRIBUTE = "data-scroll-container";

export const ScrollbarWidget = React.forwardRef<HTMLDivElement, {
	maxHeight: string;
	isGutterReserved?: boolean;
	className?: string;
	onScroll?: React.UIEventHandler<HTMLDivElement>;
	children?: React.ReactNode;
}>(({ maxHeight, isGutterReserved = false, className, onScroll, children }, ref) => (
	<div
		ref={ref}
		className={clsx(
			scrollbarStyles["scrollbar-widget"],
			className,
			{
				[scrollbarStyles["scrollbar-widget--fill"]]: maxHeight === "100%",
				[scrollbarStyles["scrollbar-widget--gutter-reserved"]]: isGutterReserved
			}
		)}
		style={{ maxHeight }}
		{...{ [SCROLL_CONTAINER_ATTRIBUTE]: "" }}
		onScroll={onScroll}
	>
		{children}
	</div>
));

ScrollbarWidget.displayName = "ScrollbarWidget"