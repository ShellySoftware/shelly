import React from "react";

export const FileManifestIcon = React.memo<{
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
			fill="var(--file-icon-faf5ff)"
			stroke="var(--file-icon-834df0)"
		/>
		<path
			d="M5.64488 11H4.54688V4.70001H5.97338L7.90388 9.24951L8.01188 9.60051L8.11538 9.24951L10.0054 4.70001H11.4499V11H10.3474V6.51801L10.3609 6.27951L8.40338 11H7.57988L5.63138 6.31101L5.64488 6.51801V11Z"
			fill="var(--file-icon-834df0)"
		/>
	</svg>
));

FileManifestIcon.displayName = "FileManifestIcon";