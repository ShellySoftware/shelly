import clsx from "clsx";
import React, { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import projectsStyles from "../projects.module.scss";
import { dialogApi } from "@/api/dialog.api";
import { Project } from "@/interfaces/projects.interface";
import { ButtonWidget, CardWidget, StyledTextWidget, TooltipWidget } from "@/widget";
import { formatDays } from "@/utils/format.util";
import { Logo } from "@/routes/projects/parts/common.parts";

export const Status: React.FC<{
	project: Project;
	volume: string | null;
	busy: "start" | "stop" | "restart" | "logo" | null;
	onRun: (isRunning: boolean) => void;
	onRestart: () => void;
	onLogo: (logo: string | null) => void;
	onDelete: () => void;
}> = ({ project, volume, busy, onRun, onRestart, onLogo, onDelete }) => {
	const { t, i18n } = useTranslation();
	const fileRef = useRef<HTMLInputElement>(null);
	const [isTooBig, setIsTooBig] = useState(false);

	const pickLogo = async () => {
		const picked = await dialogApi.pickImage(t("projects.logo.pick-title"), t("projects.logo.pick-filter"), 256 * 1024).catch(() => null);
		if (!picked) return;
		setIsTooBig(!picked.dataUrl);
		if (picked.dataUrl) onLogo(picked.dataUrl);
	}

	const pick = (file: File | undefined) => {
		if (!file) return;
		setIsTooBig(file.size > 256 * 1024);
		if (file.size > 256 * 1024) return;
		const reader = new FileReader();
		reader.onload = () => typeof reader.result === "string" && onLogo(reader.result);
		reader.readAsDataURL(file);
	}

	const upload = (
		<ButtonWidget
			variant="secondary"
			size="small"
			borderRadius="12px"
			text={t("projects.logo.upload")}
			isLoading={busy === "logo"}
			isDisabled={!!project.siteLogo || (busy !== null && busy !== "logo")}
			onClick={() => (dialogApi.isAvailable() ? void pickLogo() : fileRef.current?.click())}
		/>
	);

	const rows: [string, string][] = [
		[t("projects.status.state"), t(project.isRunning ? "projects.running" : "projects.stopped")],
		...(project.isRunning && project.startedAt ? [[t("projects.status.uptime"), formatDays(Date.now() - project.startedAt, i18n.language)] as [string, string]] : []),
		[t("projects.status.version"), project.version]
	];
	if (volume) rows.push([t("projects.status.volume"), volume]);

	return (
		<CardWidget title={t("projects.status.title")}>
			<div className={projectsStyles.badge}>
				<span
					aria-hidden
					className={projectsStyles.badge__icon}
				>
					<Logo
						project={project}
						size={22}
					/>
				</span>
				<span className={projectsStyles.badge__body}>
					<StyledTextWidget
						size="s14"
						weight="w500"
					>
						{t("projects.logo.title")}
					</StyledTextWidget>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={clsx(
							projectsStyles.badge__text,
							{
								[projectsStyles["badge__text--error"]]: isTooBig
							}
						)}
					>
						{isTooBig ? t("projects.logo.too-big") : t(`projects.logo.${project.siteLogo ? "site" : project.customLogo ? "custom" : "standard"}`)}
					</StyledTextWidget>
				</span>
				<input
					ref={fileRef}
					hidden
					type="file"
					accept="image/png,image/svg+xml,image/x-icon,image/vnd.microsoft.icon,image/jpeg,image/webp"
					onChange={event => {
						pick(event.target.files?.[0]);
						event.target.value = "";
					}}
				/>
			</div>
			<div className={projectsStyles.badge__actions}>
				{project.siteLogo ? <TooltipWidget text={t("projects.logo.locked")}>{upload}</TooltipWidget> : upload}
				<ButtonWidget
					variant="secondary"
					size="small"
					borderRadius="12px"
					text={t("projects.logo.remove")}
					isDisabled={!!project.siteLogo || !project.customLogo || busy !== null}
					onClick={() => {
						setIsTooBig(false);
						onLogo(null);
					}}
				/>
			</div>
			<div className={projectsStyles.status}>
				{rows.map(([label, value]) => (
					<div
						key={label}
						className={projectsStyles.status__row}
					>
						<StyledTextWidget
							size="s14"
							weight="w400"
							className={projectsStyles.status__label}
						>
							{label}
						</StyledTextWidget>
						<StyledTextWidget
							size="s14"
							weight="w500"
						>
							{value}
						</StyledTextWidget>
					</div>
				))}
			</div>
			<div className={projectsStyles.status__actions}>
				{project.isRunning ? (
					<ButtonWidget
						variant="secondary"
						borderRadius="12px"
						text={t("projects.status.stop")}
						isLoading={busy === "stop"}
						isDisabled={busy !== null && busy !== "stop"}
						onClick={() => onRun(false)}
					/>
				) : (
					<ButtonWidget
						variant="primary"
						borderRadius="12px"
						text={t("projects.status.start")}
						isLoading={busy === "start"}
						isDisabled={busy !== null && busy !== "start"}
						onClick={() => onRun(true)}
					/>
				)}
				<ButtonWidget
					variant="secondary"
					borderRadius="12px"
					text={t("projects.status.restart")}
					isLoading={busy === "restart"}
					isDisabled={!project.isRunning || (busy !== null && busy !== "restart")}
					onClick={onRestart}
				/>
				<ButtonWidget
					variant="tertiary"
					borderRadius="12px"
					text={t("projects.delete.button")}
					isDisabled={busy !== null}
					onClick={onDelete}
				/>
			</div>
		</CardWidget>
	);
}

Status.displayName = "Projects.Status";