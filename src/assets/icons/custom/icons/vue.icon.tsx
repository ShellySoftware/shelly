import React from "react";

export const VueIcon = React.memo<{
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
			fillRule="evenodd"
			clipRule="evenodd"
			d="M1.5 3.5H6.3L12 13.4L17.7 3.5H22.5L12 21.5L1.5 3.5ZM7.6 3.5H10.6L12 5.9L13.4 3.5H16.4L12 11.1L7.6 3.5Z"
		/>
	</svg>
));

VueIcon.displayName = "VueIcon";