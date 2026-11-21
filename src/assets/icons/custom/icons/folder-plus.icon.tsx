import React from "react";

export const FolderPlusIcon = React.memo<{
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
			d="M9.0497 2.00003C9.9807 1.99003 10.8498 2.42042 11.4198 3.15042L12.2997 4.32034C12.5797 4.67034 13.0001 4.87991 13.4501 4.87991H16.5194C20.2094 4.87991 22.0099 6.85066 21.9999 10.8907V15.7598C21.9999 19.6198 19.6199 22 15.7499 22H8.24013C4.39013 22 1.99989 19.62 1.99989 15.75V8.24026C1.99989 4.10037 3.8398 2.00014 7.46962 2.00003H9.0497ZM12 10.6C12.41 10.6 12.75 10.94 12.75 11.35V13.79H15.2C15.61 13.79 15.95 14.12 15.95 14.54C15.95 14.95 15.61 15.29 15.2 15.29H12.75V17.73C12.75 18.14 12.41 18.48 12 18.48C11.59 18.48 11.25 18.14 11.25 17.73V15.29H8.8C8.39 15.29 8.05 14.95 8.05 14.54C8.05 14.12 8.39 13.79 8.8 13.79H11.25V11.35C11.25 10.94 11.59 10.6 12 10.6Z"
		/>
	</svg>
));

FolderPlusIcon.displayName = "FolderPlusIcon";