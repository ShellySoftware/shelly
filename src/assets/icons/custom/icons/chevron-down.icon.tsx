import React from "react";

export const ChevronDownIcon = React.memo<{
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
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="M6.5 9.5L12 15L17.5 9.5"
		/>
	</svg>
));

ChevronDownIcon.displayName = "ChevronDownIcon";