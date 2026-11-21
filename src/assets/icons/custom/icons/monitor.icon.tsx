import React from "react";

export const MonitorIcon = React.memo<{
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
			d="M6.2 3H17.8C20.1 3 22 4.9 22 7.2V12.8C22 15.1 20.1 17 17.8 17H6.2C3.9 17 2 15.1 2 12.8V7.2C2 4.9 3.9 3 6.2 3ZM8 19.6H16C16.5 19.6 16.9 20 16.9 20.5C16.9 21 16.5 21.4 16 21.4H8C7.5 21.4 7.1 21 7.1 20.5C7.1 20 7.5 19.6 8 19.6Z"
		/>
	</svg>
));

MonitorIcon.displayName = "MonitorIcon";