import React from "react";

export const MoonIcon = React.memo<{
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
		<path
			fill="currentColor"
			d="M20.9 14.4C19.8 14.9 18.6 15.2 17.3 15.2C12.6 15.2 8.8 11.4 8.8 6.7C8.8 5.4 9.1 4.2 9.6 3.1C9.8 2.6 9.4 2.1 8.9 2.3C5 3.6 2.2 7.3 2.2 11.6C2.2 17 6.6 21.4 12 21.4C16.3 21.4 20 18.6 21.3 14.7C21.5 14.2 21.4 14.2 20.9 14.4Z"
		/>
	</svg>
));

MoonIcon.displayName = "MoonIcon";