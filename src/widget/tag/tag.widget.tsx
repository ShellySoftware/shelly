import clsx from "clsx";
import React from "react";
import tagStyles from "./tag.module.scss";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const TagWidget: React.FC<{
	tone: "success" | "warning" | "neutral";
	hasDot?: boolean;
	isPlain?: boolean;
	children: React.ReactNode;
}> = ({ tone, hasDot = false, isPlain = false, children }) => (
	<StyledTextWidget
		size="s12"
		weight="w500"
		className={clsx(
			tagStyles["tag-widget"],
			tagStyles[`tag-widget--${tone}`],
			{
				[tagStyles["tag-widget--dot"]]: hasDot,
				[tagStyles["tag-widget--plain"]]: isPlain
			}
		)}
	>
		{children}
	</StyledTextWidget>
);