import React from "react";

export const FolderWwwIcon = React.memo<{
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
			d="M6 11.5C6 8.468 8.468 6 11.5 6c1 0 1.938.271 2.747.74h.253V6A1.5 1.5 0 0 0 13 4.5H8.192L6.3 2.5H3A1.5 1.5 0 0 0 1.5 4v8A1.5 1.5 0 0 0 3 13.5h3.316v-.177A5.456 5.456 0 0 1 6 11.5Z"
		/>
		<path
			fill="var(--file-icon-edf3ff)"
			stroke="var(--file-icon-3574f0)"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="M11.5 15.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
		/>
		<path
			fill="none"
			stroke="var(--file-icon-3574f0)"
			strokeMiterlimit="10"
			d="M7.5 11.5h8m-4 4c.828 0 1.5-1.79 1.5-4s-.672-4-1.5-4-1.5 1.79-1.5 4 .672 4 1.5 4Z"
		/>
		<path
			fill="none"
			stroke="var(--file-icon-6c707e)"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="M14.5 6.312V6A1.5 1.5 0 0 0 13 4.5H8.192L6.3 2.5H3A1.5 1.5 0 0 0 1.5 4v8A1.5 1.5 0 0 0 3 13.5h2.85"
		/>
	</svg>
));

FolderWwwIcon.displayName = "FolderWwwIcon";