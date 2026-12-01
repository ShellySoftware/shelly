import clsx from "clsx";
import React from "react";
import { useTranslation } from "react-i18next";
import projectsStyles from "./projects.module.scss";
import { ImportFinding, ImportFix, ImportReport } from "@/interfaces/import.interface";
import { CheckboxWidget, InputFloatingWidget, NoticeWidget, StyledTextWidget } from "@/widget";

const SHOWN_PATHS = 3;

export const unfixedBlockers = (report: ImportReport, fixes: ImportFix[]): ImportFinding[] => report.findings.filter(finding => (
	finding.severity === "blocker" && (finding.fix === null || !fixes.includes(finding.fix))
));

export const defaultFixes = (report: ImportReport): ImportFix[] => [...new Set(report.findings.flatMap(finding => (finding.fix ? [finding.fix] : [])))];

const Finding: React.FC<{ finding: ImportFinding; isFixed: boolean; onFixed: (isFixed: boolean) => void }> = ({ finding, isFixed, onFixed }) => {
	const { t } = useTranslation();
	const key = `projects.import.findings.${finding.code}`;
	const kinds = (finding.details.kinds ?? "").split(", ").filter(Boolean).map(kind => t(`projects.import.kinds.${kind}`)).join(", ");
	const values = { ...finding.details, kinds };
	const text = finding.code === "no-entry" && finding.details.entry ? t(`${key}.text-entry`, values) : t(`${key}.text`, values);
	const rest = finding.paths.length - SHOWN_PATHS;

	return (
		<li
			className={clsx(
				projectsStyles.finding,
				{
					[projectsStyles["finding--blocker"]]: finding.severity === "blocker",
					[projectsStyles["finding--resolved"]]: !!finding.fix && isFixed
				}
			)}
		>
			<span
				aria-hidden
				className={projectsStyles.finding__mark}
			/>
			<div className={projectsStyles.finding__body}>
				<StyledTextWidget
					size="s14"
					weight="w600"
				>
					{t(`${key}.title`, values)}
				</StyledTextWidget>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={projectsStyles.finding__text}
				>
					{text}
				</StyledTextWidget>
				{finding.paths.length > 0 && (
					<span className={projectsStyles.finding__paths}>
						{finding.paths.slice(0, SHOWN_PATHS).join(", ")}
						{rest > 0 && ` ${t("projects.import.more", { count: rest })}`}
					</span>
				)}
				{finding.fix && (
					<CheckboxWidget
						isChecked={isFixed}
						text={t(`projects.import.fixes.${finding.fix}`)}
						onChange={onFixed}
					/>
				)}
			</div>
		</li>
	);
}

Finding.displayName = "Import.Finding";

export const ImportReportPart: React.FC<{
	report: ImportReport;
	fixes: ImportFix[];
	id: string;
	idProblem?: string;
	onFixes: (fixes: ImportFix[]) => void;
	onId: (id: string) => void;
}> = ({ report, fixes, id, idProblem, onFixes, onId }) => {
	const { t } = useTranslation();
	const blockers = unfixedBlockers(report, fixes);

	return (
		<div className={projectsStyles.report}>
			<div className={projectsStyles.report__head}>
				<StyledTextWidget
					size="s14"
					weight="w600"
					className={projectsStyles.report__name}
				>
					{report.name}
				</StyledTextWidget>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={projectsStyles.report__count}
				>
					{t("projects.import.files", { count: report.fileCount })}
				</StyledTextWidget>
			</div>
			<div className={projectsStyles.create__field}>
				<InputFloatingWidget
					type="text"
					name="import-id"
					maxLength={32}
					placeholder={t("projects.create.id")}
					value={id}
					isError={!!idProblem}
					errorMessage={idProblem}
					onChange={event => onId(event.target.value.toLowerCase())}
				/>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={projectsStyles.create__hint}
				>
					{t("projects.import.id-hint", { id: id || "my-project" })}
				</StyledTextWidget>
			</div>
			{report.findings.length === 0 ? (
				<NoticeWidget tone="neutral">{t("projects.import.clean")}</NoticeWidget>
			) : (
				<ul className={projectsStyles.report__list}>
					{report.findings.map(finding => (
						<Finding
							key={`${finding.code}:${finding.paths.join(",")}`}
							finding={finding}
							isFixed={!!finding.fix && fixes.includes(finding.fix)}
							onFixed={isFixed => {
								if (!finding.fix) return;
								onFixes(isFixed ? [...fixes, finding.fix] : fixes.filter(fix => fix !== finding.fix));
							}}
						/>
					))}
				</ul>
			)}
			{blockers.length > 0 && <NoticeWidget>{t("projects.import.blocked")}</NoticeWidget>}
		</div>
	);
}

ImportReportPart.displayName = "Import.Report";