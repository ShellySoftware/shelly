import React from "react";

export const FileCaddyIcon = React.memo<{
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
		<circle
			cx="8"
			cy="8"
			r="6.5"
			fill="var(--file-icon-edf3ff)"
			stroke="var(--file-icon-3574f0)"
		/>
		<path
			d="M6 8V6a2 2 0 0 1 4 0"
			stroke="var(--file-icon-6c707e)"
			strokeWidth="1.5"
			strokeLinecap="round"
		/>
		<rect
			x="4.5"
			y="7.5"
			width="7"
			height="4.5"
			rx="1"
			fill="var(--file-icon-208a3c)"
		/>
		<path
			d="M8 9.25v1"
			stroke="var(--file-icon-ffffff)"
			strokeLinecap="round"
		/>
	</svg>
));

FileCaddyIcon.displayName = "FileCaddyIcon";