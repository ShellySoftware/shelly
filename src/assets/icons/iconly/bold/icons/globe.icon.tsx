import React from "react";

export const GlobeIcon = React.memo<{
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
			d="M12 2C9.6 2 8.3 6.4 8.05 11.25H15.95C15.7 6.4 14.4 2 12 2ZM8.75 2.54C5.03 3.82 2.34 7.18 2.03 11.25H6.55C6.74 7.59 7.4 4.7 8.75 2.54ZM15.25 2.54C18.97 3.82 21.66 7.18 21.97 11.25H17.45C17.26 7.59 16.6 4.7 15.25 2.54ZM12 22C9.6 22 8.3 17.6 8.05 12.75H15.95C15.7 17.6 14.4 22 12 22ZM8.75 21.46C5.03 20.18 2.34 16.82 2.03 12.75H6.55C6.74 16.41 7.4 19.3 8.75 21.46ZM15.25 21.46C18.97 20.18 21.66 16.82 21.97 12.75H17.45C17.26 16.41 16.6 19.3 15.25 21.46Z"
		/>
	</svg>
));

GlobeIcon.displayName = "GlobeIcon";