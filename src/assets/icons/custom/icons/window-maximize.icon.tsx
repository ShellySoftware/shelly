import React from "react";

export const WindowMaximizeIcon = React.memo<{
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
			<rect x="5.5" y="5.5" width="13" height="13" rx="2" />
		</g>
	</svg>
));

WindowMaximizeIcon.displayName = "WindowMaximizeIcon";