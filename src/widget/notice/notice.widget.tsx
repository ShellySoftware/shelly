import clsx from "clsx";
import React from "react";
import noticeStyles from "./notice.module.scss";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const NoticeWidget: React.FC<{ tone?: "danger" | "warning" | "neutral"; action?: React.ReactNode; children: React.ReactNode }> = ({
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
		{action && <span className={noticeStyles["notice-widget__action"]}>{action}</span>}
	</div>
);