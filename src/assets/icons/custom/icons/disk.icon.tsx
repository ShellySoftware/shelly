import React from "react";

export const DiskIcon = React.memo<{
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
			d="M7 2.5H17C19.2 2.5 21 4.3 21 6.5V17.5C21 19.7 19.2 21.5 17 21.5H7C4.8 21.5 3 19.7 3 17.5V6.5C3 4.3 4.8 2.5 7 2.5ZM12 5.6C9.18 5.6 6.9 7.88 6.9 10.7C6.9 13.52 9.18 15.8 12 15.8C14.82 15.8 17.1 13.52 17.1 10.7C17.1 7.88 14.82 5.6 12 5.6ZM12 9.5C12.66 9.5 13.2 10.04 13.2 10.7C13.2 11.36 12.66 11.9 12 11.9C11.34 11.9 10.8 11.36 10.8 10.7C10.8 10.04 11.34 9.5 12 9.5ZM7.6 17.4C7.06 17.4 6.6 17.86 6.6 18.4C6.6 18.94 7.06 19.4 7.6 19.4C8.14 19.4 8.6 18.94 8.6 18.4C8.6 17.86 8.14 17.4 7.6 17.4Z"
		/>
	</svg>
));

DiskIcon.displayName = "DiskIcon";