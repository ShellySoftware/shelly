import React from "react";

export const FolderResourcesIcon = React.memo<{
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
			d="M8.39 12.5a1.487 1.487 0 0 1-.39-1v-2C8 8.673 8.673 8 9.5 8h2c.386 0 .734.15 1 .39.266-.24.614-.39 1-.39h1V6A1.5 1.5 0 0 0 13 4.5H8.192L6.3 2.5H3A1.5 1.5 0 0 0 1.5 4v8A1.5 1.5 0 0 0 3 13.5h5c0-.386.15-.734.39-1Z"
		/>
		<path
			fill="none"
			stroke="var(--file-icon-6c707e)"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="M14.5 7.5V6A1.5 1.5 0 0 0 13 4.5H8.192L6.3 2.5H3A1.5 1.5 0 0 0 1.5 4v8A1.5 1.5 0 0 0 3 13.5h4.5"
		/>
		<path
			fill="var(--file-icon-edf3ff)"
			stroke="var(--file-icon-3574f0)"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="M11.5 13.5h-2v2h2v-2Zm0-4h-2v2h2v-2Zm4 0h-2v2h2v-2Zm0 4h-2v2h2v-2Z"
		/>
	</svg>
));

FolderResourcesIcon.displayName = "FolderResourcesIcon";