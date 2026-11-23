import clsx from "clsx";
import React from "react";
import noticeStyles from "./notice.module.scss";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const NoticeWidget: React.FC<{ tone?: "danger" | "warning"; action?: React.ReactNode; children: React.ReactNode }> = ({
	tone = "danger", action, children
}) => (
	<div
		role="alert"
		className={clsx(
			noticeStyles["notice-widget"],
			noticeStyles[`notice-widget--${tone}`]
		)}
	>
		<StyledTextWidget
			size="s14"
			weight="w400"
		>
			{children}
		</StyledTextWidget>
		{action}
	</div>
);