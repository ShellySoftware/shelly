import React from "react";

export const FileBeamIcon = React.memo<{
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
			width="16"
			height="16"
			fill="black"
			fillOpacity="0"
		/>
		<path
			d="M0 8L16 0V2.67L0 8Z"
			fill="var(--file-icon-a91e3b)"
		/>
		<path
			d="M0 8L16 2.67001V5.34001L0 8Z"
			fill="var(--file-icon-460075)"
		/>
		<path
			d="M16 7.99999V5.32999L0 7.99999H16Z"
			fill="var(--file-icon-6787c5)"
		/>
		<path
			d="M16 8H0L16 10.67V8Z"
			fill="var(--file-icon-7abc42)"
		/>
		<path
			d="M0 8L16 10.67V13.34L0 8Z"
			fill="var(--file-icon-ebe820)"
		/>
		<path
			d="M0 8L16 13.33V16L0 8Z"
			fill="var(--file-icon-eaaa20)"
		/>
	</svg>
));

FileBeamIcon.displayName = "FileBeamIcon";