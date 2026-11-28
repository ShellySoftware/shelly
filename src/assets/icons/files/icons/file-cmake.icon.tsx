import React from "react";

export const FileCmakeIcon = React.memo<{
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
			<path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M8 0.519623L15.3846 15.0011L9.23077 12.3567L8 0.519623Z"
				fill="url(#fi-file-cmake-light-paint0_linear_4895_51152)"
			/>
			<path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M5.47702 10.7567L15.3847 15.0011H0.615479L5.47702 10.7567Z"
				fill="url(#fi-file-cmake-light-paint1_linear_4895_51152)"
			/>
			<path
				d="M8.00009 0.519623L8.76789 7.90492L5.48685 10.7609L5.47702 10.7567L0.615479 15.0011L8.00009 0.519623Z"
				fill="url(#fi-file-cmake-light-paint2_linear_4895_51152)"
			/>
			<defs>
				<linearGradient
					id="fi-file-cmake-light-paint0_linear_4895_51152"
					x1="4.4092"
					y1="8.15849"
					x2="15.9417"
					y2="13.8777"
					gradientUnits="userSpaceOnUse"
				>
					<stop stopColor="#B83535" />
					<stop
						offset="1"
						stopColor="#FD5B5A"
					/>
				</linearGradient>
				<linearGradient
					id="fi-file-cmake-light-paint1_linear_4895_51152"
					x1="18.3388"
					y1="13.2254"
					x2="14.309"
					y2="6.52139"
					gradientUnits="userSpaceOnUse"
				>
					<stop stopColor="#01B202" />
					<stop
						offset="1"
						stopColor="#0FE90F"
					/>
				</linearGradient>
				<linearGradient
					id="fi-file-cmake-light-paint2_linear_4895_51152"
					x1="4.13379"
					y1="-5.25933"
					x2="-7.38941"
					y2="1.64919"
					gradientUnits="userSpaceOnUse"
				>
					<stop stopColor="#7777E9" />
					<stop
						offset="1"
						stopColor="#01009A"
					/>
				</linearGradient>
			</defs>
		</g>
		<g className="file-icon__dark">
			<path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M8 0.519623L15.3846 15.0011L9.23077 12.3567L8 0.519623Z"
				fill="url(#fi-file-cmake-dark-paint0_linear_4895_51154)"
			/>
			<path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M5.47702 10.7567L15.3847 15.0011H0.615479L5.47702 10.7567Z"
				fill="url(#fi-file-cmake-dark-paint1_linear_4895_51154)"
			/>
			<path
				d="M8.00009 0.519623L8.76789 7.90492L5.48685 10.7609L5.47702 10.7567L0.615479 15.0011L8.00009 0.519623Z"
				fill="url(#fi-file-cmake-dark-paint2_linear_4895_51154)"
			/>
			<defs>
				<linearGradient
					id="fi-file-cmake-dark-paint0_linear_4895_51154"
					x1="4.4092"
					y1="8.15849"
					x2="15.9417"
					y2="13.8777"
					gradientUnits="userSpaceOnUse"
				>
					<stop stopColor="#B83535" />
					<stop
						offset="1"
						stopColor="#FD5B5A"
					/>
				</linearGradient>
				<linearGradient
					id="fi-file-cmake-dark-paint1_linear_4895_51154"
					x1="18.3388"
					y1="13.2254"
					x2="14.309"
					y2="6.52139"
					gradientUnits="userSpaceOnUse"
				>
					<stop stopColor="#01B202" />
					<stop
						offset="1"
						stopColor="#0FE90F"
					/>
				</linearGradient>
				<linearGradient
					id="fi-file-cmake-dark-paint2_linear_4895_51154"
					x1="4.13379"
					y1="-5.25933"
					x2="-7.38941"
					y2="1.64919"
					gradientUnits="userSpaceOnUse"
				>
					<stop stopColor="#7777E9" />
					<stop
						offset="1"
						stopColor="#01009A"
					/>
				</linearGradient>
			</defs>
		</g>
	</svg>
));

FileCmakeIcon.displayName = "FileCmakeIcon";