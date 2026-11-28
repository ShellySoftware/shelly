import React from "react";

export const FileAngularIcon = React.memo<{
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
			d="M8.00003 1L1.48303 3.324L2.47703 11.941L8.00003 15L13.523 11.941L14.517 3.324L8.00003 1Z"
			fill="var(--file-icon-dd0031)"
		/>
		<path
			d="M8 1V2.554V2.547V9.638V15L13.523 11.941L14.517 3.324L8 1Z"
			fill="var(--file-icon-c3002f)"
		/>
		<path
			d="M8.00003 2.547L3.92603 11.682H5.44503L6.26402 9.638H9.72203L10.541 11.682H12.06L8.00003 2.547ZM9.19003 8.378H6.81003L8.00003 5.515L9.19003 8.378Z"
			fill="white"
		/>
	</svg>
));

FileAngularIcon.displayName = "FileAngularIcon";