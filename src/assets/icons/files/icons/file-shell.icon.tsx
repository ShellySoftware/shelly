import React from "react";

export const FileShellIcon = React.memo<{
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
			fill="var(--file-icon-ebecf0)"
			stroke="var(--file-icon-6c707e)"
		/>
		<path
			d="M4 6L6 8L4 10"
			stroke="var(--file-icon-6c707e)"
			strokeWidth="1.2"
		/>
		<path
			d="M7.5 10.5H11.5"
			stroke="var(--file-icon-6c707e)"
			strokeWidth="1.2"
		/>
	</svg>
));

FileShellIcon.displayName = "FileShellIcon";