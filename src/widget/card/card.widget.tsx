import clsx from "clsx";
import React from "react";
import { Link } from "react-router-dom";
import cardStyles from "./card.module.scss";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const CardWidget: React.FC<{
	title?: string;
	action?: React.ReactNode;
	isDark?: boolean;
	className?: string;
	children: React.ReactNode;
}> = ({ title, action, isDark = false, className, children }) => (
	<section className={clsx(
		cardStyles["card-widget"],
		{
			[cardStyles["card-widget--dark"]]: isDark
		},
		className
	)}>
		{(title || action) && (
			<div className={cardStyles["card-widget__head"]}>
				{title && (
					<StyledTextWidget
						as="h2"
						size="s16"
						weight="w600"
					>
						{title}
					</StyledTextWidget>
				)}
				{action}
			</div>
		)}
		{children}
	</section>
);

export const ChipWidget: React.FC<{ to?: string; children: React.ReactNode }> = ({ to, children }) => {
	const chip = (
		<StyledTextWidget
			size="s12"
			weight="w400"
			className={clsx(
				cardStyles["chip-widget"],
				{
					[cardStyles["chip-widget--link"]]: !!to
				}
			)}
		>
			{children}
		</StyledTextWidget>
	);

	return to ? (
		<Link
			to={to}
			className={cardStyles["chip-widget__link"]}
		>
			{chip}
		</Link>
	) : chip;
}