import React from "react";

export const PlayNextIcon = React.memo<{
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
			d="M6.93 5.33C6.07 4.75 5 5.38 5 6.43V17.57C5 18.62 6.07 19.25 6.93 18.67L15.13 13.1C15.9 12.58 15.9 11.42 15.13 10.9L6.93 5.33Z"
		/>
		<path
			fill="currentColor"
			d="M18.25 5C18.94 5 19.5 5.56 19.5 6.25V17.75C19.5 18.44 18.94 19 18.25 19C17.56 19 17 18.44 17 17.75V6.25C17 5.56 17.56 5 18.25 5Z"
		/>
	</svg>
));

PlayNextIcon.displayName = "PlayNextIcon";