import React from "react";

export const FileArchiveIcon = React.memo<{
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
			x="2.5"
			y="2.5"
			width="11"
			height="11"
			rx="1.5"
			fill="var(--file-icon-e7effd)"
			stroke="var(--file-icon-3574f0)"
		/>
		<rect
			x="6"
			y="4"
			width="2"
			height="2"
			rx="0.5"
			fill="var(--file-icon-3574f0)"
		/>
		<rect
			x="6"
			y="8"
			width="2"
			height="2"
			rx="0.5"
			fill="var(--file-icon-3574f0)"
		/>
		<rect
			x="8"
			y="10"
			width="2"
			height="2"
			rx="0.5"
			fill="var(--file-icon-3574f0)"
		/>
		<rect
			x="8"
			y="6"
			width="2"
			height="2"
			rx="0.5"
			fill="var(--file-icon-3574f0)"
		/>
	</svg>
));

FileArchiveIcon.displayName = "FileArchiveIcon";