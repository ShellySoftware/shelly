import React from "react";

export const PauseIcon = React.memo<{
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
			d="M8.25 4.5C9.22 4.5 10 5.28 10 6.25V17.75C10 18.72 9.22 19.5 8.25 19.5C7.28 19.5 6.5 18.72 6.5 17.75V6.25C6.5 5.28 7.28 4.5 8.25 4.5Z"
		/>
		<path
			fill="currentColor"
			d="M15.75 4.5C16.72 4.5 17.5 5.28 17.5 6.25V17.75C17.5 18.72 16.72 19.5 15.75 19.5C14.78 19.5 14 18.72 14 17.75V6.25C14 5.28 14.78 4.5 15.75 4.5Z"
		/>
	</svg>
));

PauseIcon.displayName = "PauseIcon";