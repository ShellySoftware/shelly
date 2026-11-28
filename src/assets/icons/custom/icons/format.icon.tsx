import React from "react";

export const FormatIcon = React.memo<{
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
			strokeWidth="2.2"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M4 6H20" />
			<path d="M9 10H20" />
			<path d="M9 14H20" />
			<path d="M4 18H20" />
			<path d="M4 10L6.5 12L4 14" />
		</g>
	</svg>
));

FormatIcon.displayName = "FormatIcon";