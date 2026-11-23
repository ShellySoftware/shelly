import React from "react";

export const ReactIcon = React.memo<{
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
			strokeWidth={1.6}
		>
			<ellipse
				cx={12}
				cy={12}
				rx={9.5}
				ry={3.8}
			/>
			<ellipse
				cx={12}
				cy={12}
				rx={9.5}
				ry={3.8}
				transform="rotate(60 12 12)"
			/>
			<ellipse
				cx={12}
				cy={12}
				rx={9.5}
				ry={3.8}
				transform="rotate(120 12 12)"
			/>
		</g>
		<circle
			cx={12}
			cy={12}
			r={1.9}
			fill="currentColor"
		/>
	</svg>
));

ReactIcon.displayName = "ReactIcon";