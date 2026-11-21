import React, { useMemo } from "react";
import loaderSpinnerStyles from "./loader-spinner.module.scss";

export const LoaderSpinnerWidget = React.memo<{
	size: number; borderWidth: number;
}>(({ size, borderWidth }) => {
	const { half, radius, arcLength, gapLength } = useMemo(() => {
		const half = size / 2;
		const radius = Math.max(1, half - borderWidth / 2 - 1);
		const circumference = 2 * Math.PI * radius;
		const arcLength = circumference * 0.75;
		return { half, radius, arcLength, gapLength: circumference - arcLength }
	}, [size, borderWidth]);

	return (
		<div
			className={loaderSpinnerStyles["loader-spinner-widget"]}
			style={{ width: size, height: size }}
		>
			<svg
				width={size}
				height={size}
				viewBox={`0 0 ${size} ${size}`}
				xmlns="http://www.w3.org/2000/svg"
			>
				<circle
					className={loaderSpinnerStyles["loader-spinner-widget__circle"]}
					cx={half}
					cy={half}
					r={radius}
					strokeWidth={borderWidth}
					fill="none"
					strokeDasharray={`${arcLength} ${gapLength}`}
				/>
			</svg>
		</div>
	);
});

LoaderSpinnerWidget.displayName = "LoaderSpinnerWidget";