import React from "react";

export const PlayPreviousIcon = React.memo<{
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
			d="M17.07 5.33C17.93 4.75 19 5.38 19 6.43V17.57C19 18.62 17.93 19.25 17.07 18.67L8.87 13.1C8.1 12.58 8.1 11.42 8.87 10.9L17.07 5.33Z"
		/>
		<path
			fill="currentColor"
			d="M5.75 5C6.44 5 7 5.56 7 6.25V17.75C7 18.44 6.44 19 5.75 19C5.06 19 4.5 18.44 4.5 17.75V6.25C4.5 5.56 5.06 5 5.75 5Z"
		/>
	</svg>
));

PlayPreviousIcon.displayName = "PlayPreviousIcon";