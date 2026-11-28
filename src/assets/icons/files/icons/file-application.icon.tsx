import React from "react";

export const FileApplicationIcon = React.memo<{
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
			x="1.5"
			y="2.5"
			width="13"
			height="11"
			rx="1.5"
			fill="var(--file-icon-e7effd)"
			stroke="var(--file-icon-3574f0)"
		/>
		<path
			d="M4 5.5H5"
			stroke="var(--file-icon-3574f0)"
			strokeLinecap="round"
		/>
		<path
			d="M7 5.5H8"
			stroke="var(--file-icon-3574f0)"
			strokeLinecap="round"
		/>
	</svg>
));

FileApplicationIcon.displayName = "FileApplicationIcon";