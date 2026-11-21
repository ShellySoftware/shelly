import React from "react";
import { useTranslation } from "react-i18next";
import { MonitorIcon, MoonIcon, SunIcon } from "@/assets/icons/custom";
import { useTheme } from "@/hooks/theme.use";
import { ButtonIconWidget, TooltipWidget } from "@/widget";

const ICONS = { system: MonitorIcon, light: SunIcon, dark: MoonIcon }

export const ThemeToggleLayout: React.FC = () => {
	const { t } = useTranslation();
	const { theme, next } = useTheme();

	const label = t("theme.switch", { theme: t(`theme.${theme}`) });

	return (
		<TooltipWidget text={label}>
			<ButtonIconWidget
				variant="square"
				icon={ICONS[theme]}
				label={label}
				size={20}
				onClick={next}
			/>
		</TooltipWidget>
	);
}