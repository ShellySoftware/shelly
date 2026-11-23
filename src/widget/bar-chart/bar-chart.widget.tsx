import clsx from "clsx";
import React from "react";
import barChartStyles from "./bar-chart.module.scss";
import { TooltipWidget } from "@/widget/base-widget/tooltip/tooltip.widget";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const BarChartWidget: React.FC<{
	label: string;
	bars: { label: string; value: number | null; tip: string }[];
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
					{bars.map((bar, index) => {
						const isHighlighted = index === highlight;
						const barElement = (
							<span
								className={clsx(
									barChartStyles["bar-chart-widget__bar"],
									{
										[barChartStyles["bar-chart-widget__bar--accent"]]: isHighlighted,
										[barChartStyles["bar-chart-widget__bar--empty"]]: bar.value === null
									}
								)}
							>
								{isHighlighted && (
									<StyledTextWidget
										size="s12"
										weight="w500"
										className={barChartStyles["bar-chart-widget__tip"]}
									>
										{bar.tip}
									</StyledTextWidget>
								)}
							</span>
						);
						return (
							<span
								key={bar.label}
								role="img"
								aria-label={bar.tip}
								className={barChartStyles["bar-chart-widget__column"]}
								style={{ "--bar-height": `${bar.value === null ? 2 : Math.max(2, bar.value)}%` } as React.CSSProperties}
							>
								{isHighlighted || bar.value === null ? <span className={barChartStyles["bar-chart-widget__anchor"]}>{barElement}</span> : (
									<TooltipWidget
										text={bar.tip}
										tone="pill"
										className={barChartStyles["bar-chart-widget__anchor"]}
									>
										{barElement}
									</TooltipWidget>
								)}
							</span>
						);
					})}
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