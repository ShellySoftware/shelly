import React from "react";

export const FileTomlIcon = React.memo<{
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
			fill="var(--file-icon-f5f8fe)"
			stroke="var(--file-icon-3574f0)"
		/>
		<path
			d="M5.21826 4.5H10.7783V5.645H8.61826V11.5H7.38826V5.645H5.21826V4.5Z"
			fill="var(--file-icon-3574f0)"
		/>
	</svg>
));

FileTomlIcon.displayName = "FileTomlIcon";