import React from "react";

export const TimeCircleIcon = React.memo<{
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
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			d="M12 2.00009C17.53 2.00009 22 6.48009 22 12.0001C22 17.5301 17.53 22.0001 12 22.0001C6.48 22.0001 2 17.5301 2 12.0001C2 6.48009 6.48 2.00009 12 2.00009ZM11.6504 6.92978C11.2405 6.92978 10.9006 7.25993 10.9004 7.67978V12.7306C10.9006 12.9903 11.0398 13.2303 11.2695 13.3702L15.1904 15.7101C15.3103 15.7799 15.4402 15.8204 15.5801 15.8204C15.83 15.8204 16.0797 15.6901 16.2197 15.4503C16.4297 15.1003 16.32 14.64 15.96 14.42L12.4004 12.2999V7.67978C12.4002 7.26006 12.0601 6.92999 11.6504 6.92978Z"
		/>
	</svg>
));

TimeCircleIcon.displayName = "TimeCircleIcon";