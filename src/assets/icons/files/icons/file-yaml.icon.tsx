import React from "react";

export const FileYamlIcon = React.memo<{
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
			fill="var(--file-icon-fff7f7)"
			stroke="var(--file-icon-db3b4b)"
		/>
		<path
			d="M8.59335 11.5H7.44937V8.845L5 4.5H6.25791L7.83861 7.38L8.02848 7.775L8.21835 7.37L9.75633 4.5H11L8.59335 8.835V11.5Z"
			fill="var(--file-icon-db3b4b)"
		/>
	</svg>
));

FileYamlIcon.displayName = "FileYamlIcon";