import clsx from "clsx";
import React from "react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import { CameraIcon, ChatIcon, FolderIcon, GlobeIcon, VolumeUpIcon } from "@/assets/icons/iconly/bold";
import projectsStyles from "../projects.module.scss";
import { ProjectIcon } from "@/interfaces/overview.interface";
import { Project, ProjectTab } from "@/interfaces/projects.interface";
import { CardWidget, StyledTextWidget } from "@/widget";
import { pickLocalized } from "@/utils/format.util";

export const PROJECT_ICONS = { folder: FolderIcon, camera: CameraIcon, bot: ChatIcon, music: VolumeUpIcon, globe: GlobeIcon } satisfies Record<ProjectIcon, unknown>;

export const Logo: React.FC<{ project: Project; size: number }> = ({ project, size }) => {
	const Icon = PROJECT_ICONS[project.icon];
	const logo = project.customLogo ?? project.siteLogo;

	return logo ? (
		<img
			alt=""
			src={logo}
			className={projectsStyles.logo}
		/>
	) : <Icon size={size} />;
}

Logo.displayName = "Projects.Logo";

export const List: React.FC<{ projects: Project[]; tab: ProjectTab }> = ({ projects, tab }) => {
	const { t, i18n } = useTranslation();

	return (
		<CardWidget className={projectsStyles.list}>
			<nav
				aria-label={t("projects.list")}
				className={projectsStyles.list__items}
			>
				{projects.map(project => (
					<NavLink
						key={project.id}
						to={tab === "settings" ? `/projects/${project.id}` : `/projects/${project.id}/${tab}`}
						className={({ isActive }) => clsx(
							projectsStyles.list__item,
							{
								[projectsStyles["list__item--active"]]: isActive
							}
						)}
					>
						<span
							aria-hidden
							className={projectsStyles.list__icon}
						>
							<Logo
								project={project}
								size={16}
							/>
						</span>
						<StyledTextWidget
							size="s14"
							weight="w500"
							className={projectsStyles.list__name}
						>
							{pickLocalized(project.name, i18n.language)}
						</StyledTextWidget>
						<span
							title={t(project.isFailing ? "projects.failing" : project.isRunning ? "projects.running" : "projects.stopped")}
							className={clsx(
								projectsStyles.list__state,
								{
									[projectsStyles["list__state--running"]]: project.isRunning,
									[projectsStyles["list__state--failing"]]: project.isFailing
								}
							)}
						/>
					</NavLink>
				))}
			</nav>
		</CardWidget>
	);
}

List.displayName = "Projects.List";

export const Row: React.FC<{ title: React.ReactNode; text: string; side: React.ReactNode; isMonospace?: boolean; isTextMonospace?: boolean }> = ({
	title, text, side, isMonospace = false, isTextMonospace = false
}) => (
	<div className={projectsStyles.row}>
		<span className={projectsStyles.row__body}>
			<StyledTextWidget
				size="s14"
				weight="w500"
				className={clsx(
					projectsStyles.row__title,
					{
						[projectsStyles["row__title--monospace"]]: isMonospace
					}
				)}
			>
				{title}
			</StyledTextWidget>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={clsx(
					projectsStyles.row__text,
					{
						[projectsStyles["row__text--monospace"]]: isTextMonospace
					}
				)}
			>
				{text}
			</StyledTextWidget>
		</span>
		<span className={projectsStyles.row__side}>{side}</span>
	</div>
);

Row.displayName = "Projects.Row";

export const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
	<StyledTextWidget
		size="s12"
		weight="w400"
		className={projectsStyles.note}
	>
		{children}
	</StyledTextWidget>
);

Note.displayName = "Projects.Note";

export const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
	<StyledTextWidget
		size="s14"
		weight="w400"
		className={projectsStyles.empty}
	>
		{children}
	</StyledTextWidget>
);

Empty.displayName = "Projects.Empty";

export const SETTINGS_EXAMPLE = `[settings]
volume = { type = "volume" }
enabled = { type = "toggle" }`;

export const PERMISSIONS_EXAMPLE = `[permissions]
volumes = ["tank/files"]
notifications = true`;

export const Schema: React.FC<{ source: string; note: string; title?: string }> = ({ source, note, title }) => {
	const { t } = useTranslation();

	return (
		<div className={projectsStyles.code}>
			<StyledTextWidget
				size="s12"
				weight="w600"
			>
				{title ?? t("projects.schema.title")}
			</StyledTextWidget>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={projectsStyles.row__text}
			>
				{note}
			</StyledTextWidget>
			<pre className={projectsStyles.schema}>{source}</pre>
		</div>
	);
}

Schema.displayName = "Projects.Schema";