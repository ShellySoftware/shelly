import React from "react";

export const BluetoothIcon = React.memo<{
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
		<path
			stroke="currentColor"
			strokeWidth="2.2"
			strokeLinecap="round"
			strokeLinejoin="round"
			d="M7 7.5L17 16.5L12 21V3L17 7.5L7 16.5"
		/>
	</svg>
));

BluetoothIcon.displayName = "BluetoothIcon";