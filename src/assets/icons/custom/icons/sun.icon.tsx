import React from "react";

export const SunIcon = React.memo<{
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
		<circle
			cx="12"
			cy="12"
			r="4.6"
			fill="currentColor"
		/>
		<g
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M12 2.5V4.3M12 19.7V21.5M2.5 12H4.3M19.7 12H21.5M5.3 5.3L6.55 6.55M17.45 17.45L18.7 18.7M5.3 18.7L6.55 17.45M17.45 6.55L18.7 5.3" />
		</g>
	</svg>
));

SunIcon.displayName = "SunIcon";