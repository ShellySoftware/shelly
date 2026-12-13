import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import routesStyles from "./routes.module.scss";
import { appApi, Welcome } from "@/api/app.api";
import { autostartApi } from "@/api/autostart.api";
import { AuthLayout } from "@/layout/auth.layout";
import { ButtonWidget, NoticeWidget, SegmentedControlWidget, StyledTextWidget, ToggleSwitchWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { Language, setLanguage } from "@/utils/i18n.util";

const Row: React.FC<{ title: string; text?: string; children: React.ReactNode }> = ({ title, text, children }) => (
	<div className={routesStyles.welcome__row}>
		<span className={routesStyles.welcome__text}>
			<StyledTextWidget
				size="s14"
				weight="w600"
			>
				{title}
			</StyledTextWidget>
			{text && (
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={routesStyles.welcome__hint}
				>
					{text}
				</StyledTextWidget>
			)}
		</span>
		{children}
	</div>
);

export const WelcomeRoute: React.FC<{ welcome: Welcome; onDone: () => void }> = ({ welcome, onDone }) => {
	const { t, i18n } = useTranslation();
	const [isAutostart, setIsAutostart] = useState(true);
	const [isInMenu, setIsInMenu] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	const finish = async () => {
		setIsLoading(true);
		setError(null);
		try {
			await autostartApi.set(isAutostart);
			await appApi.finishWelcome(welcome.canAddToMenu && isInMenu);
			onDone();
		} catch (caught) {
			setError(errorMessage(caught));
			setIsLoading(false);
		}
	}

	return (
		<AuthLayout
			screen="welcome"
			title={t("welcome.title")}
			subtitle={t("welcome.subtitle")}
		>
			<div className={routesStyles.welcome}>
				<Row title={t("welcome.language")}>
					<SegmentedControlWidget<Language>
						label={t("welcome.language")}
						size="small"
						options={[{ value: "ru", label: "Русский" }, { value: "en", label: "English" }]}
						value={i18n.language === "ru" ? "ru" : "en"}
						onChange={setLanguage}
					/>
				</Row>
				<Row
					title={t("welcome.autostart")}
					text={t("welcome.autostart-text")}
				>
					<ToggleSwitchWidget
						label={t("welcome.autostart")}
						isChecked={isAutostart}
						onChange={setIsAutostart}
					/>
				</Row>
				{welcome.canAddToMenu && (
					<Row
						title={t("welcome.menu")}
						text={t("welcome.menu-text")}
					>
						<ToggleSwitchWidget
							label={t("welcome.menu")}
							isChecked={isInMenu}
							onChange={setIsInMenu}
						/>
					</Row>
				)}
			</div>
			{error && <NoticeWidget tone="warning">{error}</NoticeWidget>}
			<div className={routesStyles.submit}>
				<ButtonWidget
					variant="primary"
					borderRadius="12px"
					text={t("welcome.continue")}
					isLoading={isLoading}
					onClick={() => void finish()}
				/>
			</div>
		</AuthLayout>
	);
}