import React from "react";
import { useTranslation } from "react-i18next";
import projectsStyles from "../projects.module.scss";
import { SettingField, SettingValue } from "@/interfaces/projects.interface";
import { ButtonWidget, InputSimpleWidget, SecretFieldWidget, SelectOptionWidget, StyledTextWidget, ToggleSwitchWidget, TooltipWidget } from "@/widget";
import { pickLocalized } from "@/utils/format.util";
import { numberError } from "@/utils/project-settings.util";
import { Empty, SETTINGS_EXAMPLE, Schema } from "@/routes/projects/parts/common.parts";

export const Field: React.FC<{ field: SettingField; value: SettingValue | undefined; volumes: string[]; onChange: (value: SettingValue) => void }> = ({
	field, value, volumes, onChange
}) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
	const label = pickLocalized(field.label, language);

	const control = (() => {
		switch (field.kind) {
			case "volume":
				return (
					<SelectOptionWidget
						label={label}
						options={volumes.map(volume => ({ value: volume, label: volume }))}
						value={String(value ?? "")}
						onChange={onChange}
					/>
				);
			case "number":
				return (
					<InputSimpleWidget
						type="number"
						name={field.key}
						inputMode="numeric"
						value={typeof value === "number" && !Number.isNaN(value) ? String(value) : ""}
						iconRight={(
							<StyledTextWidget
								size="s14"
								weight="w400"
								className={projectsStyles.field__unit}
							>
								{pickLocalized(field.unit, language)}
							</StyledTextWidget>
						)}
						isError={numberError(field, value)}
						errorMessage={numberError(field, value) ? t("projects.settings.range", { min: field.min, max: field.max }) : undefined}
						onChange={event => onChange(event.target.value === "" ? Number.NaN : Number(event.target.value))}
					/>
				);
			case "toggle":
				return (
					<span className={projectsStyles.field__toggle}>
						<ToggleSwitchWidget
							label={label}
							isChecked={value === true}
							onChange={onChange}
						/>
					</span>
				);
			case "choice":
				return (
					<SelectOptionWidget
						label={label}
						options={field.options.map(option => ({ value: option.value, label: pickLocalized(option.label, language) }))}
						value={String(value ?? "")}
						onChange={onChange}
					/>
				);
			case "folders":
				return (
					<span className={projectsStyles.field__folders}>
						<StyledTextWidget
							size="s14"
							weight="w400"
							className={projectsStyles.field__list}
						>
							{Array.isArray(value) && value.length > 0 ? value.join(", ") : t("projects.settings.no-folders")}
						</StyledTextWidget>
						<TooltipWidget text={t("projects.settings.folders-soon")}>
							<ButtonWidget
								variant="secondary"
								size="small"
								borderRadius="12px"
								text={t("projects.settings.change")}
								isDisabled
							/>
						</TooltipWidget>
					</span>
				);
			case "secret":
				return (
					<SecretFieldWidget
						isFloating={false}
						name={field.key}
						autoComplete="off"
						placeholder={t("projects.settings.secret")}
						value={String(value ?? "")}
						onChange={event => onChange(event.target.value)}
					/>
				);
		}
	})();

	return (
		<div className={projectsStyles.field}>
			<span className={projectsStyles.field__text}>
				<StyledTextWidget
					size="s14"
					weight="w500"
				>
					{label}
				</StyledTextWidget>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={projectsStyles.field__hint}
				>
					{pickLocalized(field.hint, language)}
				</StyledTextWidget>
			</span>
			<div className={projectsStyles.field__control}>{control}</div>
		</div>
	);
}

Field.displayName = "Projects.Field";

export const SettingsEmpty: React.FC = () => {
	const { t } = useTranslation();

	return (
		<>
			<Empty>{t("projects.settings.empty")}</Empty>
			<Schema
				source={SETTINGS_EXAMPLE}
				title={t("projects.schema.how-title")}
				note={t("projects.schema.how-settings")}
			/>
		</>
	);
}

SettingsEmpty.displayName = "Projects.SettingsEmpty";