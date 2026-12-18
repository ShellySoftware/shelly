import clsx from "clsx";
import React from "react";
import statStyles from "./stat.module.scss";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";
import { SkeletonLineWidget, SkeletonWidget } from "@/widget/skeleton/skeleton.widget";

export const BarsWidget: React.FC<{ values: number[] }> = ({ values }) => {
	const max = Math.max(...values, 1);

	return (
		<span
			aria-hidden
			className={statStyles["bars-widget"]}
		>
			{values.map((value, index) => (
				<i
					key={index}
					className={clsx(
						statStyles["bars-widget__bar"],
						{
							[statStyles["bars-widget__bar--accent"]]: index === values.length - 3
						}
					)}
					style={{ height: `${Math.max(12, (value / max) * 100)}%` }}
				/>
			))}
		</span>
	);
}

export const StatWidget: React.FC<{
	label: string;
	value: string;
	suffix?: string;
	foot: React.ReactNode;
	history: number[];
}> = ({ label, value, suffix, foot, history }) => (
	<div className={statStyles["stat-widget"]}>
		<div className={statStyles["stat-widget__top"]}>
			<span>
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={statStyles["stat-widget__label"]}
				>
					{label}
				</StyledTextWidget>
				<StyledTextWidget
					size="s20"
					weight="w600"
					className={statStyles["stat-widget__value"]}
				>
					{value}
					{suffix && (
						<StyledTextWidget
							size="s14"
							weight="w500"
							className={statStyles["stat-widget__suffix"]}
						>
							{suffix}
						</StyledTextWidget>
					)}
				</StyledTextWidget>
			</span>
			<BarsWidget values={history} />
		</div>
		<StyledTextWidget
			size="s12"
			weight="w400"
			className={statStyles["stat-widget__foot"]}
		>
			{foot}
		</StyledTextWidget>
	</div>
);

export const StatSkeletonWidget: React.FC = () => (
	<div className={statStyles["stat-widget"]}>
		<div className={statStyles["stat-widget__top"]}>
			<span className={statStyles["stat-widget__skeleton"]}>
				<span className={statStyles["stat-widget__label"]}>
					<SkeletonLineWidget
						width={96}
						height={12}
						box={20}
					/>
				</span>
				<SkeletonLineWidget
					width={120}
					height={20}
					box={26}
				/>
			</span>
			<SkeletonWidget
				width={44}
				height={34}
			/>
		</div>
		<span className={statStyles["stat-widget__foot"]}>
			<SkeletonLineWidget
				width="62%"
				box={16}
			/>
		</span>
	</div>
);