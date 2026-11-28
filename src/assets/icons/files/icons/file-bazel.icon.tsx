import React from "react";

export const FileBazelIcon = React.memo<{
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
			d="M4.5 1L8 4.5L4.5 8L1 4.5L4.5 1Z"
			fill="var(--file-icon-76d275)"
		/>
		<path
			d="M1 4.5V8L4.5 11.5V8L1 4.5Z"
			fill="var(--file-icon-43a047)"
		/>
		<path
			d="M11.5 1L15 4.5L11.5 8L8 4.5L11.5 1Z"
			fill="var(--file-icon-76d275)"
		/>
		<path
			d="M15 4.5V8L11.5 11.5V8L15 4.5Z"
			fill="var(--file-icon-43a047)"
		/>
		<path
			d="M8 4.5L11.5 8L8 11.5L4.5 8L8 4.5Z"
			fill="var(--file-icon-43a047)"
		/>
		<path
			d="M8 11.5V15L4.5 11.5V8L8 11.5Z"
			fill="var(--file-icon-00701a)"
		/>
		<path
			d="M8 11.5L11.5 8V11.5L8 15V11.5Z"
			fill="var(--file-icon-004300)"
		/>
	</svg>
));

FileBazelIcon.displayName = "FileBazelIcon";