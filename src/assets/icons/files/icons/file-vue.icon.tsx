import React from "react";

export const FileVueIcon = React.memo<{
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
			d="M9.73205 2.00001L8 5.00001L6.26796 2.00001H0.5L8 14.9905L15.5 2.00001H9.73205Z"
			fill="var(--file-icon-41b883)"
		/>
		<path
			d="M9.73204 2L8 5L6.26795 2H3.5L8 9.79416L12.5 2H9.73204Z"
			fill="var(--file-icon-34495e)"
		/>
	</svg>
));

FileVueIcon.displayName = "FileVueIcon";