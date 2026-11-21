import React from "react";

export const WindowRestoreIcon = React.memo<{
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
			<rect x="5" y="8.5" width="10.5" height="10.5" rx="2" />
			<path d="M8.5 5.5C8.5 5.5 9 5 10.5 5H17C18.1 5 19 5.9 19 7V13.5C19 15 18.5 15.5 18.5 15.5" />
		</g>
	</svg>
));

WindowRestoreIcon.displayName = "WindowRestoreIcon";