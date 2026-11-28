import React from "react";

export const FileImageIcon = React.memo<{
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
			fill="var(--file-icon-e7effd)"
			stroke="var(--file-icon-3574f0)"
		/>
		<path
			d="M2.5 9.33566L4.1822 7.66899C4.56052 7.29415 5.16625 7.28159 5.55979 7.64043L11.9861 13.5"
			stroke="var(--file-icon-3574f0)"
		/>
		<circle
			cx="10"
			cy="6"
			r="1.5"
			stroke="var(--file-icon-3574f0)"
		/>
	</svg>
));

FileImageIcon.displayName = "FileImageIcon";