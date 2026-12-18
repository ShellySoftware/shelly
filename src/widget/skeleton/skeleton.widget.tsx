import clsx from "clsx";
import React from "react";
import skeletonStyles from "./skeleton.module.scss";

export const SkeletonWidget = React.memo<{
	width?: number | string;
	height?: number;
	rounded?: "4px" | "12px" | "pill";
	className?: string;
}>(({ width, height, rounded = "4px", className }) => (
	<span
		className={clsx(
			skeletonStyles["skeleton-widget"],
			className,
			{
				[skeletonStyles["skeleton-widget--rounded-4px"]]: rounded === "4px",
				[skeletonStyles["skeleton-widget--rounded-12px"]]: rounded === "12px",
				[skeletonStyles["skeleton-widget--rounded-pill"]]: rounded === "pill"
			}
		)}
		style={{
			width: width ?? "100%",
			height: height ?? "100%"
		}}
	/>
));

SkeletonWidget.displayName = "SkeletonWidget";

export const SkeletonLineWidget: React.FC<{
	width?: number | string;
	height?: number;
	box: number;
	className?: string;
}> = ({ width, height = 10, box, className }) => (
	<span
		className={clsx(
			skeletonStyles["skeleton-line-widget"],
			className
		)}
		style={{ height: box }}
	>
		<SkeletonWidget
			width={width}
			height={height}
		/>
	</span>
);

const LINE_WIDTHS = ["46%", "62%", "38%", "54%", "70%", "42%"];

export const SkeletonHeadingWidget: React.FC<{ width?: number; action?: number; actionHeight?: number }> = ({ width = 140, action = 0, actionHeight = 32 }) => (
	<span
		className={skeletonStyles["skeleton-heading-widget"]}
		style={{ minHeight: actionHeight }}
	>
		<SkeletonWidget
			width={width}
			height={18}
		/>
		{action > 0 && (
			<SkeletonWidget
				width={action}
				height={actionHeight}
				rounded="12px"
			/>
		)}
	</span>
);

export const SkeletonRowsWidget: React.FC<{
	rows: number;
	icon?: number;
	side?: number;
	lines?: 1 | 2;
	sideHeight?: number;
	rowHeight?: number;
	gap?: number;
	isBordered?: boolean;
}> = ({ rows, icon = 0, side = 0, sideHeight = 28, rowHeight, lines = 2, gap = 10, isBordered = false }) => (
	<span
		className={skeletonStyles["skeleton-rows-widget"]}
		style={{ gap }}
	>
		{Array.from({ length: rows }, (_, index) => (
			<span
				key={index}
				className={clsx(
					skeletonStyles["skeleton-rows-widget__row"],
					{
						[skeletonStyles["skeleton-rows-widget__row--bordered"]]: isBordered
					}
				)}
				style={rowHeight ? { minHeight: rowHeight } : undefined}
			>
				{icon > 0 && (
					<SkeletonWidget
						width={icon}
						height={icon}
						rounded="12px"
					/>
				)}
				<span className={skeletonStyles["skeleton-rows-widget__body"]}>
					<SkeletonWidget
						width={LINE_WIDTHS[index % LINE_WIDTHS.length]}
						height={14}
					/>
					{lines === 2 && (
						<SkeletonWidget
							width={LINE_WIDTHS[(index + 3) % LINE_WIDTHS.length]}
							height={10}
						/>
					)}
				</span>
				{side > 0 && (
					<SkeletonWidget
						width={side}
						height={sideHeight}
						rounded={sideHeight < 28 ? "pill" : "12px"}
					/>
				)}
			</span>
		))}
	</span>
);