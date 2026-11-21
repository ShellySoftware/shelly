import React from "react";

export const CloseIcon = React.memo<{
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
			<path d="M6.5 6.5L17.5 17.5" />
			<path d="M17.5 6.5L6.5 17.5" />
		</g>
	</svg>
));

CloseIcon.displayName = "CloseIcon";