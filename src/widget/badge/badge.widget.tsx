import clsx from "clsx";
import React from "react";
import { useTranslation } from "react-i18next";
import badgeStyles from "./badge.module.scss";

export type BadgeKind = "beta" | "soon" | "new";

export const BadgeWidget: React.FC<{ kind: BadgeKind; className?: string }> = ({ kind, className }) => {
	const { t } = useTranslation();

	return (
		<span className={clsx(
			badgeStyles["badge-widget"],
			badgeStyles[`badge-widget--${kind}`],
			className
		)}>
			{t(`common.badges.${kind}`)}
		</span>
	);
}