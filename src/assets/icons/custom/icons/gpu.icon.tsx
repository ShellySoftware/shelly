import React from "react";

export const GpuIcon = React.memo<{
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
			d="M2.8 4C3.3 4 3.7 4.4 3.7 4.9V19.1C3.7 19.6 3.3 20 2.8 20C2.3 20 1.9 19.6 1.9 19.1V4.9C1.9 4.4 2.3 4 2.8 4ZM3.7 6H19.8C21 6 22 7 22 8.2V14.3C22 15.5 21 16.5 19.8 16.5H3.7V6ZM11.5 7.95C9.68 7.95 8.2 9.43 8.2 11.25C8.2 13.07 9.68 14.55 11.5 14.55C13.32 14.55 14.8 13.07 14.8 11.25C14.8 9.43 13.32 7.95 11.5 7.95ZM11.5 10.15C12.11 10.15 12.6 10.64 12.6 11.25C12.6 11.86 12.11 12.35 11.5 12.35C10.89 12.35 10.4 11.86 10.4 11.25C10.4 10.64 10.89 10.15 11.5 10.15ZM17.1 9C16.77 9 16.5 9.27 16.5 9.6V12.9C16.5 13.23 16.77 13.5 17.1 13.5H19C19.33 13.5 19.6 13.23 19.6 12.9V9.6C19.6 9.27 19.33 9 19 9H17.1ZM8 17.5H15.5V19.2C15.5 19.64 15.14 20 14.7 20H8.8C8.36 20 8 19.64 8 19.2V17.5Z"
		/>
	</svg>
));

GpuIcon.displayName = "GpuIcon";