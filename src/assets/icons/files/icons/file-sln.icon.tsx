import React from "react";

export const FileSlnIcon = React.memo<{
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
			d="m6.265 12.448 4-5.8a1.488 1.488 0 0 1 1.234-.636c.501 0 .963.239 1.236.639l2.275 3.298.489-.172V4.5a2 2 0 0 0-2-2H2.5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3.532l-.013-.383c.029-.238.107-.469.246-.669Z"
		/>
		<path
			fill="none"
			stroke="var(--file-icon-6c707e)"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="M2.5 5.5h11m2 4.277V4.5a2 2 0 0 0-2-2h-11a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3.132"
		/>
		<path
			fill="var(--file-icon-faf5ff)"
			stroke="var(--file-icon-834df0)"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="m11.5 7.5-4 5.8 4 2.2 4-2.2-4-5.8Z"
		/>
		<path
			fill="none"
			stroke="var(--file-icon-834df0)"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="M11.5 8v7"
		/>
	</svg>
));

FileSlnIcon.displayName = "FileSlnIcon";