import React from "react";

export const ExternalIcon = React.memo<{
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
			<path d="M11 4.5H7.5A3 3 0 0 0 4.5 7.5V16.5A3 3 0 0 0 7.5 19.5H16.5A3 3 0 0 0 19.5 16.5V13" />
			<path d="M14 4.5H19.5V10" />
			<path d="M19.5 4.5L11.5 12.5" />
		</g>
	</svg>
));

ExternalIcon.displayName = "ExternalIcon";