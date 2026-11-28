import React from "react";

export const FileIgnoredIcon = React.memo<{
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
			fill="var(--file-icon-ebecf0)"
			stroke="var(--file-icon-6c707e)"
		/>
		<path
			d="M3.5 12.5L12.5 3.5"
			stroke="var(--file-icon-6c707e)"
		/>
	</svg>
));

FileIgnoredIcon.displayName = "FileIgnoredIcon";