import React from "react";
import { NAUTILUS } from "@/layout/logo.layout";

export const FileShellyIcon = React.memo<{
	size?: number;
	className?: string;
}>(({ size = 16, className }) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 16 16"
		fill="none"
		aria-hidden
		className={className}
		xmlns="http://www.w3.org/2000/svg"
	>
		<rect
			x="1"
			y="1"
			width="14"
			height="14"
			rx="3.5"
			fill="var(--base-color-accent)"
		/>
		<g
			transform="translate(2.6 2.6) scale(0.17)"
			stroke="#FFFFFF"
			strokeWidth="6.2"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			{NAUTILUS.map(path => <path key={path} d={path} />)}
		</g>
	</svg>
));

FileShellyIcon.displayName = "FileShellyIcon";