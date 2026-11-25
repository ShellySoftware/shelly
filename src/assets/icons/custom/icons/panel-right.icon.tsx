import React from "react";

export const PanelRightIcon = React.memo<{
	size?: number;
	className?: string;
}>(({ size = 24, className }) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="none"
		aria-hidden
		className={className}
		xmlns="http://www.w3.org/2000/svg"
	>
		<g
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<rect
				x="3.5"
				y="4.5"
				width="17"
				height="15"
				rx="3.5"
			/>
			<path d="M14.5 4.5V19.5" />
		</g>
	</svg>
));

PanelRightIcon.displayName = "PanelRightIcon";