import React from "react";

export const BoxIcon = React.memo<{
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
			fill="currentColor"
			stroke="currentColor"
			strokeWidth={1.6}
			strokeLinejoin="round"
		>
			<path d="M12 3L19.6 6.9L12 10.5L4.4 6.9Z" />
			<path d="M3.4 8.9L10.6 12.4V20.9L3.4 17.1Z" />
			<path d="M20.6 8.9L13.4 12.4V20.9L20.6 17.1Z" />
		</g>
	</svg>
));

BoxIcon.displayName = "BoxIcon";