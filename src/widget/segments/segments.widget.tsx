import React from "react";
import segmentsStyles from "./segments.module.scss";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export interface Segment {
	label: string;
	value: string;
	weight: number;
	color: string;
}

export const SegmentsWidget: React.FC<{ segments: Segment[] }> = ({ segments }) => {
	const columns = { gridTemplateColumns: segments.map(segment => `minmax(56px, ${segment.weight}fr)`).join(" ") }

	return (
		<div className={segmentsStyles["segments-widget"]}>
			<div
				className={segmentsStyles["segments-widget__row"]}
				style={columns}
			>
				{segments.map(segment => (
					<StyledTextWidget
						key={segment.label}
						size="s14"
						weight="w400"
						className={segmentsStyles["segments-widget__value"]}
					>
						{segment.value}
					</StyledTextWidget>
				))}
			</div>
			<div
				aria-hidden
				className={segmentsStyles["segments-widget__row"]}
				style={columns}
			>
				{segments.map(segment => (
					<i
						key={segment.label}
						className={segmentsStyles["segments-widget__bar"]}
						style={{ backgroundColor: segment.color }}
					/>
				))}
			</div>
			<div
				className={segmentsStyles["segments-widget__row"]}
				style={columns}
			>
				{segments.map(segment => (
					<StyledTextWidget
						key={segment.label}
						size="s12"
						weight="w400"
						className={segmentsStyles["segments-widget__label"]}
						style={{ "--segment-color": segment.color } as React.CSSProperties}
					>
						{segment.label}
					</StyledTextWidget>
				))}
			</div>
		</div>
	);
}