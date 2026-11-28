import React from "react";

export const BranchIcon = React.memo<{
	size?: number;
	className?: string;
}>(({ size = 24, className }) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="none"
		aria-hidden
		className={className}
		xmlns="http://www.w3.org/2000/svg"
	>
		<g
			stroke="currentColor"
			strokeWidth="2.2"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<circle
				cx="6"
				cy="5"
				r="2.5"
			/>
			<circle
				cx="6"
				cy="19"
				r="2.5"
			/>
			<circle
				cx="18"
				cy="7"
				r="2.5"
			/>
			<path d="M6 7.5V16.5" />
			<path d="M18 9.5C18 14 6 12 6 16.5" />
		</g>
	</svg>
));

BranchIcon.displayName = "BranchIcon";