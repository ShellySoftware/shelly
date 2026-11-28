import React from "react";

export const FileHIcon = React.memo<{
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
		<g className="file-icon__light">
			<rect
				x="2.5"
				y="2.5"
				width="11"
				height="11"
				rx="1.5"
				fill="#FFF4EB"
				stroke="#F28C35"
			/>
			<path
				d="M5.25464 4.5H6.26464V7.45H9.73464V4.5H10.7496V11.5H9.73464V8.395H6.26464V11.5H5.25464V4.5Z"
				fill="#F28C35"
			/>
		</g>
		<g className="file-icon__dark">
			<rect
				x="2.5"
				y="2.5"
				width="11"
				height="11"
				rx="1.5"
				fill="#45322B"
				stroke="#C77D55"
			/>
			<path
				d="M5.25488 4.5H6.26488V7.45H9.73488V4.5H10.7499V11.5H9.73488V8.395H6.26488V11.5H5.25488V4.5Z"
				fill="#C77D55"
			/>
		</g>
	</svg>
));

FileHIcon.displayName = "FileHIcon";