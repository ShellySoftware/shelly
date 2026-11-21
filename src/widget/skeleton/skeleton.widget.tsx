import clsx from "clsx";
import React from "react";
import skeletonStyles from "./skeleton.module.scss";

export const SkeletonWidget = React.memo<{
	width?: number;
	height?: number;
	rounded?: "4px" | "12px" | "pill";
	className?: string;
}>(({ width, height, rounded = "4px", className }) => (
	<span
		className={clsx(skeletonStyles["skeleton-widget"], className, {
			[skeletonStyles["skeleton-widget--rounded-4px"]]: rounded === "4px",
			[skeletonStyles["skeleton-widget--rounded-12px"]]: rounded === "12px",
			[skeletonStyles["skeleton-widget--rounded-pill"]]: rounded === "pill"
		})}
		style={{
			width: width ?? "100%",
			height: height ?? "100%"
		}}
	/>
));

SkeletonWidget.displayName = "SkeletonWidget";