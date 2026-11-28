import React from "react";

export const FileHaskellIcon = React.memo<{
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
			d="M1 12.9998L4.29425 8L1 3H3.47069L6.76493 8L3.47069 12.9998H1Z"
			fill="var(--file-icon-473d62)"
		/>
		<path
			d="M4.29492 12.9998L7.58917 8L4.29492 3H6.76561L13.3541 13H10.8837L8.82492 9.87519L6.76572 13L4.29492 12.9998Z"
			fill="var(--file-icon-8d4f8a)"
		/>
		<path
			d="M12.255 10.0826L11.1569 8.41582H15.0002V10.0827L12.255 10.0826ZM10.6078 7.58276L9.50977 5.91602H15.0002V7.58276H10.6078Z"
			fill="var(--file-icon-b5218b)"
		/>
	</svg>
));

FileHaskellIcon.displayName = "FileHaskellIcon";