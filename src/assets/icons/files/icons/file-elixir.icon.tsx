import React from "react";

export const FileElixirIcon = React.memo<{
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
				width="10"
				height="16"
				fill="black"
				fillOpacity="0"
				transform="translate(3)"
			/>
			<path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M8.44206 0C7.31912 0.413073 6.23511 1.61872 5.19003 3.61695C3.62242 6.61429 1.59776 10.8736 4.38573 14.2459C5.67552 15.806 7.80514 16.7268 10.5999 15.2685C12.8451 14.097 13.4695 10.7349 12.6635 9.15509C11.0008 5.89615 9.31385 5.09234 8.86212 3.07129C8.56097 1.72392 8.42096 0.700157 8.44206 0Z"
				fill="#460075"
			/>
		</g>
		<g className="file-icon__dark">
			<rect
				width="10"
				height="16"
				fill="black"
				fillOpacity="0"
				transform="translate(3)"
			/>
			<path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M8.44206 0C7.31912 0.413073 6.23511 1.61872 5.19003 3.61695C3.62242 6.61429 1.59776 10.8736 4.38573 14.2459C5.67552 15.806 7.80514 16.7268 10.5999 15.2685C12.8451 14.097 13.4695 10.7349 12.6635 9.15509C11.0008 5.89615 9.31385 5.09234 8.86212 3.07129C8.56097 1.72392 8.42096 0.700157 8.44206 0Z"
				fill="rgb(112, 0, 188)"
			/>
		</g>
	</svg>
));

FileElixirIcon.displayName = "FileElixirIcon";