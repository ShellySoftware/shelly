import clsx from "clsx";
import React from "react";
import barChartStyles from "./bar-chart.module.scss";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const BarChartWidget: React.FC<{
	label: string;
	bars: { label: string; value: number; tip: string }[];
	highlight: number;
	axis: string[];
}> = ({ label, bars, highlight, axis }) => {
	const columns = { gridTemplateColumns: `repeat(${bars.length}, 1fr)` }

	return (
		<figure
			aria-label={label}
			className={barChartStyles["bar-chart-widget"]}
		>
			<div className={barChartStyles["bar-chart-widget__body"]}>
				<div
					aria-hidden
					className={barChartStyles["bar-chart-widget__axis"]}
				>
					{axis.map(value => (
						<StyledTextWidget
							key={value}
							size="s10"
							weight="w400"
						>
							{value}
						</StyledTextWidget>
					))}
				</div>
				<div
					className={barChartStyles["bar-chart-widget__plot"]}
					style={columns}
				>
					{bars.map((bar, index) => (
						<span
							key={bar.label}
							title={bar.tip}
							className={clsx(
								barChartStyles["bar-chart-widget__bar"],
								{
									[barChartStyles["bar-chart-widget__bar--accent"]]: index === highlight
								}
							)}
							style={{ height: `${Math.max(2, bar.value)}%` }}
						>
							{index === highlight && (
								<StyledTextWidget
									size="s10"
									weight="w500"
									className={barChartStyles["bar-chart-widget__tip"]}
								>
									{bar.tip}
								</StyledTextWidget>
							)}
						</span>
					))}
				</div>
			</div>
			<div
				aria-hidden
				className={barChartStyles["bar-chart-widget__labels"]}
				style={columns}
			>
				{bars.map(bar => (
					<StyledTextWidget
						key={bar.label}
						size="s10"
						weight="w400"
					>
						{bar.label}
					</StyledTextWidget>
				))}
			</div>
		</figure>
	);
}