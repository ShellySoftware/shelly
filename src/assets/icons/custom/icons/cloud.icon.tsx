import React from "react";

export const CloudIcon = React.memo<{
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
			d="M12.2 4.5C15.3 4.5 17.86 6.82 18.24 9.82C20.4 10.25 22 12.15 22 14.42C22 17.03 19.88 19.15 17.27 19.15H6.73C4.12 19.15 2 17.03 2 14.42C2 12.07 3.72 10.12 5.97 9.76C6.6 6.75 9.15 4.5 12.2 4.5Z"
		/>
	</svg>
));

CloudIcon.displayName = "CloudIcon";