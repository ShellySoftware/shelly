import React from "react";

export const FolderFrameworkIcon = React.memo<{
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
			d="M3 10.5C3 9.121 4.122 8 5.5 8h5c1.379 0 2.5 1.121 2.5 2.5.424-.32.947-.5 1.5-.5V6A1.5 1.5 0 0 0 13 4.5H8.192L6.3 2.5H3A1.5 1.5 0 0 0 1.5 4v8c0 .652.419 1.202 1 1.408l.5-.046V10.5Z"
		/>
		<path
			fill="var(--file-icon-edf3ff)"
			stroke="var(--file-icon-3574f0)"
			strokeMiterlimit="10"
			d="M10.5 9.5h-5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1Zm4 4a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
		/>
		<path
			fill="none"
			stroke="var(--file-icon-3574f0)"
			strokeMiterlimit="10"
			d="M13.5 12.5h-2"
		/>
		<path
			fill="var(--file-icon-3574f0)"
			d="M10 11H8v3h2v-3Zm-3 0H6v1h1v-1Zm0 2H6v1h1v-1Z"
		/>
		<path
			fill="none"
			stroke="var(--file-icon-6c707e)"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="M14.5 9.5V6A1.5 1.5 0 0 0 13 4.5H8.192L6.3 2.5H3A1.5 1.5 0 0 0 1.5 4v8c0 .652.419 1.202 1 1.408"
		/>
	</svg>
));

FolderFrameworkIcon.displayName = "FolderFrameworkIcon";