import React from "react";

export const FileNpmIcon = React.memo<{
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
		<path
			d="M1 15V1H15V15H1Z"
			fill="var(--file-icon-c12127)"
		/>
		<path
			d="M3 3H13V13H11V5H8V13H3V3Z"
			fill="white"
		/>
	</svg>
));

FileNpmIcon.displayName = "FileNpmIcon";