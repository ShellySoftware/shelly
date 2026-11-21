import React from "react";

export const WindowCloseIcon = React.memo<{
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
			strokeWidth="1.6"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M6 6L18 18" />
			<path d="M18 6L6 18" />
		</g>
	</svg>
));

WindowCloseIcon.displayName = "WindowCloseIcon";