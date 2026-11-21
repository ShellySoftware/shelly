import React from "react";

export const MenuIcon = React.memo<{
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
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M4 6.5H20" />
			<path d="M4 12H20" />
			<path d="M4 17.5H20" />
		</g>
	</svg>
));

MenuIcon.displayName = "MenuIcon";