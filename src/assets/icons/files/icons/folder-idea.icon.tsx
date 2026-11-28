import React from "react";

export const FolderIdeaIcon = React.memo<{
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
				x="9"
				y="9"
				width="7"
				height="7"
				rx="1"
				fill="black"
			/>
			<path
				d="M10.5 14.5H12.5"
				stroke="white"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M1 3.86667C1 2.83574 1.73127 2 2.63333 2H6.1217C6.39413 2 6.65477 2.11115 6.84336 2.30775L8.46667 4L13 4C14.1046 4 15 4.89543 15 6V8H10C8.89543 8 8 8.89543 8 10V14H2.63333C1.73127 14 1 13.1643 1 12.1333V3.86667Z"
				fill="#EBECF0"
			/>
			<path
				d="M2.63333 3L6.1217 3L8.04022 5H13C13.5523 5 14 5.44771 14 6V8H15V6C15 4.89543 14.1046 4 13 4L8.46667 4L6.84336 2.30775C6.65477 2.11115 6.39413 2 6.1217 2H2.63333C1.73127 2 1 2.83574 1 3.86667V12.1333C1 13.1643 1.73127 14 2.63333 14H8V13H2.63333C2.40481 13 2 12.7416 2 12.1333V3.86667C2 3.25841 2.40481 3 2.63333 3Z"
				fill="#6C707E"
			/>
		</g>
		<g className="file-icon__dark">
			<rect
				x="9"
				y="9"
				width="7"
				height="7"
				rx="1"
				fill="black"
			/>
			<path
				d="M10.5 14.5H12.5"
				stroke="#CED0D6"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M1 3.86667C1 2.83574 1.73127 2 2.63333 2H6.1217C6.39413 2 6.65477 2.11115 6.84336 2.30775L8.46667 4L13 4C14.1046 4 15 4.89543 15 6V8H10C8.89543 8 8 8.89543 8 10V14H2.63333C1.73127 14 1 13.1643 1 12.1333V3.86667Z"
				fill="#43454A"
			/>
			<path
				d="M2.63333 3L6.1217 3L8.04022 5H13C13.5523 5 14 5.44771 14 6V8H15V6C15 4.89543 14.1046 4 13 4L8.46667 4L6.84336 2.30775C6.65477 2.11115 6.39413 2 6.1217 2H2.63333C1.73127 2 1 2.83574 1 3.86667V12.1333C1 13.1643 1.73127 14 2.63333 14H8V13H2.63333C2.40481 13 2 12.7416 2 12.1333V3.86667C2 3.25841 2.40481 3 2.63333 3Z"
				fill="#CED0D6"
			/>
		</g>
	</svg>
));

FolderIdeaIcon.displayName = "FolderIdeaIcon";