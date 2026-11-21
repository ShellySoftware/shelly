import React from "react";
import { useTranslation } from "react-i18next";
import { CameraIcon, ChatIcon, FolderIcon, ImageIcon, SendIcon, ShieldDoneIcon, UploadIcon, VolumeUpIcon } from "@/assets/icons/iconly/bold";
import overviewStyles from "./overview.module.scss";
import { FileCategory, Overview as OverviewData, ProjectIcon, TaskKind } from "@/interfaces/overview.interface";
import { BarChartWidget, CardWidget, ChipWidget, ListItemWidget, ListWidget, SegmentsWidget, SkeletonWidget, StatWidget, TagWidget } from "@/widget";
import { formatBytes, formatDays, formatPercent, formatRelative, formatWeekday, pickLocalized } from "@/utils/format.util";

const PROJECT_ICONS = { folder: FolderIcon, camera: CameraIcon, bot: ChatIcon, music: VolumeUpIcon } satisfies Record<ProjectIcon, unknown>;
const TASK_ICONS = { snapshot: CameraIcon, scrub: ShieldDoneIcon, previews: ImageIcon, "cloud-copy": UploadIcon } satisfies Record<TaskKind, unknown>;
const CATEGORY_COLORS: Record<FileCategory, string> = {
	photos: "var(--base-color-category-photos)",
	videos: "var(--base-color-category-videos)",
	documents: "var(--base-color-category-documents)",
	other: "var(--base-color-category-other)"
}
const FILE_LABELS: Record<FileCategory, string> = { photos: "JPG", videos: "MP4", documents: "PDF", other: "ZIP" }
const CATEGORIES: FileCategory[] = ["photos", "videos", "documents", "other"];

const Stats: React.FC<{ data: OverviewData }> = ({ data }) => {
	const { t, i18n } = useTranslation();
	const { stats, statsHistory } = data;
	const language = i18n.language;
	const stopped = stats.projectsTotal - stats.projectsRunning;

	return (
		<div className={overviewStyles.overview__stats}>
			<StatWidget
				label={t("overview.stats.free")}
				value={formatBytes(stats.totalBytes - stats.usedBytes, language)}
				suffix={t("overview.stats.of", { total: formatBytes(stats.totalBytes, language) })}
				foot={t("overview.stats.used", { percent: formatPercent(stats.usedBytes / stats.totalBytes, language), pool: stats.pool })}
				history={statsHistory.space}
			/>
			<StatWidget
				label={t("overview.stats.projects")}
				value={String(stats.projectsRunning)}
				suffix={t("overview.stats.running")}
				foot={stopped > 0 ? t("overview.stats.stopped", { count: stopped }) : t("overview.stats.all-ok")}
				history={statsHistory.projects}
			/>
			<StatWidget
				label={t("overview.stats.snapshot")}
				value={formatRelative(stats.lastSnapshotAt, language)}
				foot={t("overview.stats.snapshots", { count: stats.snapshotsToday })}
				history={statsHistory.snapshots}
			/>
			<StatWidget
				label={t("overview.stats.uptime")}
				value={formatDays(Date.now() - stats.bootedAt, language)}
				foot={stats.system}
				history={statsHistory.uptime}
			/>
		</div>
	);
}

Stats.displayName = "Overview.Stats";

const Projects: React.FC<{ data: OverviewData }> = ({ data }) => {
	const { t, i18n } = useTranslation();

	return (
		<CardWidget
			title={t("overview.projects.title")}
			action={<ChipWidget>{t("overview.all")}</ChipWidget>}
		>
			<ListWidget>
				{data.projects.map(project => (
					<ListItemWidget
						key={project.id}
						icon={PROJECT_ICONS[project.icon]}
						iconTone="dark"
						title={pickLocalized(project.name, i18n.language)}
						text={pickLocalized(project.description, i18n.language)}
						side={(
							<TagWidget
								tone={project.isRunning ? "success" : "neutral"}
								isPlain
								hasDot
							>
								{t(`overview.projects.${project.isRunning ? "running" : "stopped"}`)}
							</TagWidget>
						)}
					/>
				))}
			</ListWidget>
		</CardWidget>
	);
}

Projects.displayName = "Overview.Projects";

const Tasks: React.FC<{ data: OverviewData }> = ({ data }) => {
	const { t, i18n } = useTranslation();

	return (
		<CardWidget
			title={t("overview.tasks.title")}
			action={<ChipWidget>{t("overview.all")}</ChipWidget>}
		>
			<ListWidget>
				{data.tasks.map(task => (
					<ListItemWidget
						key={task.id}
						icon={TASK_ICONS[task.kind]}
						title={t(`overview.tasks.kinds.${task.kind}`)}
						text={[
							t(`overview.tasks.schedule.${task.schedule}`),
							task.keepsDays ? t("overview.tasks.keeps", { count: task.keepsDays }) : t(`overview.tasks.${task.isOk ? "ok" : "failed"}`)
						].join(" · ")}
						side={formatRelative(task.lastRunAt, i18n.language)}
					/>
				))}
			</ListWidget>
		</CardWidget>
	);
}

Tasks.displayName = "Overview.Tasks";

const Storage: React.FC<{ data: OverviewData }> = ({ data }) => {
	const { t, i18n } = useTranslation();
	const { storage } = data;
	const language = i18n.language;

	return (
		<CardWidget
			title={t("overview.storage.title")}
			action={(
				<TagWidget tone={storage.isMirrored ? "success" : "warning"}>
					{t(`overview.storage.${storage.isMirrored ? "mirrored" : "single"}`, { count: storage.diskCount })}
				</TagWidget>
			)}
		>
			<div className={overviewStyles.overview__total}>
				<small>{t("overview.storage.used")}</small>
				<b>
					{t("overview.storage.used-value", {
						used: formatBytes(storage.usedBytes, language),
						percent: formatPercent(storage.usedBytes / storage.totalBytes, language),
						total: formatBytes(storage.totalBytes, language)
					})}
				</b>
			</div>
			<SegmentsWidget
				segments={CATEGORIES.map(category => ({
					label: t(`overview.categories.${category}`),
					value: formatBytes(storage.byCategory[category], language),
					weight: storage.byCategory[category],
					color: CATEGORY_COLORS[category]
				}))}
			/>
		</CardWidget>
	);
}

Storage.displayName = "Overview.Storage";

const Actions: React.FC = () => {
	const { t } = useTranslation();

	return (
		<CardWidget
			title={t("overview.actions.title")}
			isDark
		>
			<div className={overviewStyles.overview__pills}>
				{["snapshot", "check", "restart"].map(action => (
					<button
						key={action}
						type="button"
						title={t("navigation.soon")}
						disabled
						className={overviewStyles.overview__pill}
					>
						{t(`overview.actions.${action}`)}
					</button>
				))}
			</div>
			<div className={overviewStyles.overview__terminal}>
				<div className={overviewStyles["overview__terminal-head"]}>
					<span>{t("overview.actions.terminal")}</span>
					<span>{t("overview.actions.soon")}</span>
				</div>
				<div className={overviewStyles["overview__terminal-input"]}>
					<span>{t("overview.actions.placeholder")}</span>
					<span className={overviewStyles.overview__send}>
						<SendIcon size={15} />
					</span>
				</div>
			</div>
		</CardWidget>
	);
}

Actions.displayName = "Overview.Actions";

const Cpu: React.FC<{ data: OverviewData }> = ({ data }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
	const today = data.cpuWeek.length - 1;
	const bars = data.cpuWeek.map(entry => {
		const day = formatWeekday(entry.day, language);
		return { label: day, value: entry.percent, tip: t("overview.cpu.tip", { day, percent: formatPercent(entry.percent / 100, language) }) }
	});

	return (
		<CardWidget
			title={t("overview.cpu.title")}
			action={<ChipWidget>{t("overview.cpu.week")}</ChipWidget>}
		>
			<BarChartWidget
				label={t("overview.cpu.title")}
				bars={bars}
				highlight={today}
				axis={[100, 75, 50, 25, 0].map(value => formatPercent(value / 100, language))}
			/>
		</CardWidget>
	);
}

Cpu.displayName = "Overview.Cpu";

const Files: React.FC<{ data: OverviewData }> = ({ data }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;

	return (
		<CardWidget
			title={t("overview.files.title")}
			action={<ChipWidget>{t("overview.all")}</ChipWidget>}
		>
			<ListWidget>
				{data.recentFiles.map(file => (
					<ListItemWidget
						key={file.id}
						icon={FILE_LABELS[file.category]}
						iconColor={CATEGORY_COLORS[file.category]}
						iconTextColor={file.category === "photos" ? "var(--base-color-category-photos-text)" : undefined}
						title={file.name}
						text={`${formatBytes(file.sizeBytes, language)} · ${t(`overview.categories.${file.category}`)}`}
						side={formatRelative(file.modifiedAt, language)}
					/>
				))}
			</ListWidget>
		</CardWidget>
	);
}

Files.displayName = "Overview.Files";

const Skeleton: React.FC = () => (
	<>
		<div className={overviewStyles.overview__stats}>
			{[0, 1, 2, 3].map(index => <div key={index} className={overviewStyles["overview__stat-skeleton"]} />)}
		</div>
		<div className={overviewStyles.overview__grid}>
			{[0, 1, 2].map(index => (
				<div
					key={index}
					className={overviewStyles["overview__card-skeleton"]}
				>
					<SkeletonWidget
						width={120}
						height={18}
					/>
					{[0, 1, 2, 3].map(row => (
						<SkeletonWidget
							key={row}
							height={34}
							className={overviewStyles["overview__skeleton-row"]}
						/>
					))}
				</div>
			))}
		</div>
	</>
);

Skeleton.displayName = "Overview.Skeleton";

export const Overview = { Stats, Projects, Tasks, Storage, Actions, Cpu, Files, Skeleton }