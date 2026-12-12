import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import dockStyles from "./dock.module.scss";
import { taskbarApi } from "@/api/taskbar.api";
import { LogoLayout } from "@/layout/logo.layout";
import { BadgeWidget, StyledTextWidget } from "@/widget";

export const DockRoute: React.FC = () => {
	const { t } = useTranslation();
	const [isRestoring, setIsRestoring] = useState(false);

	useEffect(() => {
		document.documentElement.style.background = "transparent";
		document.body.style.background = "transparent";
	}, []);

	const restore = () => {
		setIsRestoring(true);
		void taskbarApi.set(false).catch(() => setIsRestoring(false));
	}

	return (
		<div className={dockStyles.dock}>
			<div className={dockStyles.dock__bar}>
				<button
					type="button"
					className={dockStyles.dock__shelly}
					aria-label={t("taskbar.dock.open")}
					onClick={() => void taskbarApi.openShelly()}
				>
					<LogoLayout />
				</button>
				<span className={dockStyles.dock__divider} />
				<div className={dockStyles.dock__text}>
					<span className={dockStyles.dock__title}>
						<StyledTextWidget
							size="s14"
							weight="w600"
						>
							{t("taskbar.dock.title")}
						</StyledTextWidget>
						<BadgeWidget kind="beta" />
					</span>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={dockStyles.dock__hint}
					>
						{t("taskbar.dock.hint")}
					</StyledTextWidget>
				</div>
				<button
					type="button"
					className={dockStyles.dock__restore}
					disabled={isRestoring}
					onClick={restore}
				>
					{t("taskbar.dock.restore")}
				</button>
			</div>
		</div>
	);
}