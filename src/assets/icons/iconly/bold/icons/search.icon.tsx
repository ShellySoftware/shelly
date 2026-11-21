import React from "react";

export const SearchIcon = React.memo<{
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
			d="M17.6211 17.6543C18.0076 17.2706 18.6272 17.2705 19.0137 17.6543L21.5684 19.7168H21.6123C22.129 20.2392 22.1291 21.0861 21.6123 21.6084C21.0956 22.1306 20.258 22.1304 19.7412 21.6084L17.6211 19.1787C17.4207 18.9768 17.3076 18.702 17.3076 18.416C17.3077 18.1302 17.4208 17.8561 17.6211 17.6543ZM10.5781 2C12.8527 2.00013 15.0341 2.91346 16.6426 4.53906C18.2512 6.16499 19.1553 8.37052 19.1553 10.6699C19.1553 15.458 15.3152 19.3396 10.5781 19.3398C5.84083 19.3398 2 15.4582 2 10.6699C2 5.88166 5.84083 2 10.5781 2Z"
		/>
	</svg>
));

SearchIcon.displayName = "SearchIcon";