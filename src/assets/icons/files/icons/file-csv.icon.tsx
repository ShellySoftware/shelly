import React from "react";

export const FileCsvIcon = React.memo<{
	size?: number;
	className?: string;
}>(({ size = 16, className }) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 16 16"
		fill="none"
		aria-hidden
		className={className}
		xmlns="http://www.w3.org/2000/svg"
	>
		<rect
			x="2"
			y="2"
			width="12"
			height="12"
			rx="2"
			fill="var(--file-icon-f2fcf3)"
			stroke="var(--file-icon-5fb865)"
		/>
		<path
			d="M5 5.5H11"
			stroke="var(--file-icon-5fb865)"
			strokeMiterlimit="6.69898"
			strokeLinecap="round"
		/>
		<path
			d="M5 8L11 8"
			stroke="var(--file-icon-5fb865)"
			strokeMiterlimit="6.69898"
			strokeLinecap="round"
		/>
		<path
			d="M5 10.5L9 10.5"
			stroke="var(--file-icon-5fb865)"
			strokeMiterlimit="6.69898"
			strokeLinecap="round"
		/>
	</svg>
));

FileCsvIcon.displayName = "FileCsvIcon";