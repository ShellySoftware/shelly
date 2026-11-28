import React from "react";

export const FolderWindowsIcon = React.memo<{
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
			fill="var(--file-icon-ebecf0)"
			fillRule="evenodd"
			stroke="var(--file-icon-6c707e)"
			strokeLinejoin="round"
			d="m15.5 7.5-8 1v6l8 1z"
			clipRule="evenodd"
		/>
		<path
			fill="none"
			stroke="var(--file-icon-6c707e)"
			strokeLinejoin="round"
			strokeWidth=".8"
			d="M11.5 8.36v6.28m4-3.14h-8"
		/>
		<path
			fill="var(--file-icon-ebecf0)"
			d="M6 8.5c0-.75.56-1.39 1.31-1.49l7.19-.9V6c0-.83-.67-1.5-1.5-1.5H8.19l-1.89-2H3c-.83 0-1.5.67-1.5 1.5v8c0 .83.67 1.5 1.5 1.5h3z"
		/>
		<path
			fill="none"
			stroke="var(--file-icon-6c707e)"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="M14.45 5.62C14.28 4.98 13.7 4.5 13 4.5H8.19l-1.89-2H3c-.83 0-1.5.67-1.5 1.5v8c0 .83.67 1.5 1.5 1.5h2.5"
		/>
	</svg>
));

FolderWindowsIcon.displayName = "FolderWindowsIcon";