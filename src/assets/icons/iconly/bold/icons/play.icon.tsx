import React from "react";

export const PlayIcon = React.memo<{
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
			d="M8.62 4.27C7.62 3.66 6.5 4.36 6.5 5.5V18.5C6.5 19.64 7.62 20.34 8.62 19.73L19.25 13.23C20.25 12.62 20.25 11.38 19.25 10.77L8.62 4.27Z"
		/>
	</svg>
));

PlayIcon.displayName = "PlayIcon";