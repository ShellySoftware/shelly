import React from "react";
import { useTranslation } from "react-i18next";
import layoutStyles from "./layout.module.scss";
import { StyledTextWidget, TooltipWidget } from "@/widget";
import { nextLanguage, setLanguage } from "@/utils/i18n.util";

export const LanguageToggleLayout: React.FC = () => {
	const { t, i18n } = useTranslation();

	return (
		<TooltipWidget text={t("language.switch")}>
			<button
				type="button"
				aria-label={t("language.switch")}
				className={layoutStyles.language}
				onClick={() => setLanguage(nextLanguage(i18n.language))}
			>
				<StyledTextWidget
					size="s12"
					weight="w600"
				>
					{i18n.language.toUpperCase()}
				</StyledTextWidget>
			</button>
		</TooltipWidget>
	);
}