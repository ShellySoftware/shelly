import clsx from "clsx";
import React from "react";
import { useTranslation } from "react-i18next";
import { TimeCircleIcon } from "@/assets/icons/iconly/bold";
import tasksStyles from "./tasks.module.scss";
import { Task, TaskRun } from "@/interfaces/tasks.interface";
import {
	ButtonWidget, CardWidget, SkeletonHeadingWidget, SkeletonRowsWidget, SkeletonWidget, StyledTextWidget, TagWidget, ToggleSwitchWidget, TooltipWidget
} from "@/widget";
import { formatRelative, pickLocalized } from "@/utils/format.util";

const formatDuration = (milliseconds: number, language: string): string => {
	const seconds = milliseconds / 1000;
	const [value, unit] = seconds < 90 ? [seconds, "second"] : seconds < 5400 ? [seconds / 60, "minute"] : [seconds / 3600, "hour"];
	return new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay: "short", maximumFractionDigits: 1 }).format(value);
}

const Summary: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
	const { t } = useTranslation();
	const failed = tasks.filter(task => task.runs[0]?.result === "failed").length;

	return (
		<div className={tasksStyles.summary}>
			{[
				[t("tasks.summary.total"), String(tasks.length), false],
				[t("tasks.summary.enabled"), String(tasks.filter(task => task.isEnabled && (task.owner.kind === "core" || task.owner.isRunning)).length), false],
				[t("tasks.summary.failed"), String(failed), failed > 0]
			].map(([label, value, isWarning]) => (
				<div
					key={String(label)}
					className={tasksStyles.summary__item}
				>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={tasksStyles.text}
					>
						{label}
					</StyledTextWidget>
					<StyledTextWidget
						size="s24"
						weight="w600"
						className={clsx(
							{
								[tasksStyles["summary__value--warning"]]: isWarning
							}
						)}
					>
						{value}
					</StyledTextWidget>
				</div>
			))}
		</div>
	);
}

Summary.displayName = "Tasks.Summary";

const List: React.FC<{
	tasks: Task[];
	running: string | null;
	onOpen: (task: Task) => void;
	onRun: (task: Task) => void;
	onEnable: (task: Task, isEnabled: boolean) => void;
}> = ({ tasks, running, onOpen, onRun, onEnable }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;

	return (
		<div className={tasksStyles.tasks}>
			{tasks.map(task => {
				const last = task.runs[0];
				const isStopped = task.owner.kind === "project" && !task.owner.isRunning;
				const isActive = task.isEnabled && !isStopped;
				const toggle = (
					<ToggleSwitchWidget
						label={t("tasks.enabled", { name: pickLocalized(task.name, language) })}
						isChecked={isActive}
						isDisabled={isStopped}
						onChange={isEnabled => onEnable(task, isEnabled)}
					/>
				);
				const run = (
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						text={t("tasks.run")}
						isLoading={running === task.id}
						isDisabled={isStopped || (running !== null && running !== task.id)}
						onClick={() => onRun(task)}
					/>
				);
				return (
					<div
						key={task.id}
						className={clsx(
							tasksStyles.task,
							{
								[tasksStyles["task--off"]]: !isActive
							}
						)}
					>
						<span
							aria-hidden
							className={tasksStyles.task__icon}
						>
							<TimeCircleIcon size={20} />
						</span>
						<button
							type="button"
							className={tasksStyles.task__body}
							onClick={() => onOpen(task)}
						>
							<span className={tasksStyles.task__title}>
								<StyledTextWidget
									size="s14"
									weight="w600"
								>
									{pickLocalized(task.name, language)}
								</StyledTextWidget>
								<TagWidget tone="neutral">{task.owner.kind === "core" ? t("tasks.core") : pickLocalized(task.owner.name, language)}</TagWidget>
								{(last || running === task.id) && (
									<TagWidget
										tone={running === task.id ? "neutral" : last?.result === "success" ? "success" : "warning"}
										hasDot
									>
										{running === task.id ? t("tasks.running") : t(`tasks.results.${last?.result}`)}
									</TagWidget>
								)}
							</span>
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={tasksStyles.text}
							>
								{[
									pickLocalized(task.schedule, language),
									last ? t("tasks.last", { time: formatRelative(last.startedAt, language), duration: formatDuration(last.durationMs, language) }) : t("tasks.never"),
									isStopped ? t("tasks.project-stopped") : !task.isEnabled ? t("tasks.off") : task.nextRunAt ? t("tasks.next", { time: formatRelative(task.nextRunAt, language) }) : null
								].filter(Boolean).join(" · ")}
							</StyledTextWidget>
						</button>
						<span className={tasksStyles.task__actions}>
							{isStopped ? <TooltipWidget text={t("tasks.project-stopped-hint")}>{run}</TooltipWidget> : run}
							{isStopped ? <TooltipWidget text={t("tasks.project-stopped-hint")}>{toggle}</TooltipWidget> : toggle}
						</span>
					</div>
				);
			})}
		</div>
	);
}

List.displayName = "Tasks.List";

const Runs: React.FC<{ runs: TaskRun[] }> = ({ runs }) => {
	const { t, i18n } = useTranslation();
	const time = new Intl.DateTimeFormat(i18n.language, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

	return (
		<div className={tasksStyles.runs}>
			{runs.map(run => (
				<div
					key={run.id}
					className={tasksStyles.run}
				>
					<span className={tasksStyles.run__header}>
						<TagWidget
							tone={run.result === "success" ? "success" : "warning"}
							hasDot
						>
							{t(`tasks.results.${run.result}`)}
						</TagWidget>
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={tasksStyles.text}
						>
							{[time.format(run.startedAt), formatDuration(run.durationMs, i18n.language)].join(" · ")}
						</StyledTextWidget>
					</span>
					<pre
						data-selectable
						className={clsx(
							tasksStyles.run__output,
							{
								[tasksStyles["run__output--failed"]]: run.result === "failed"
							}
						)}
					>
						{run.output}
					</pre>
				</div>
			))}
		</div>
	);
}

Runs.displayName = "Tasks.Runs";

const Skeleton: React.FC = () => (
	<>
		<div className={tasksStyles.summary}>
			{[0, 1, 2].map(index => (
				<div
					key={index}
					className={tasksStyles.summary__item}
				>
					<SkeletonWidget
						width={110}
						height={10}
						className={tasksStyles["summary__skeleton-label"]}
					/>
					<SkeletonWidget
						width={36}
						height={28}
						className={tasksStyles["summary__skeleton-value"]}
					/>
				</div>
			))}
		</div>
		<CardWidget>
			<SkeletonHeadingWidget
				action={286}
				actionHeight={36}
			/>
			<SkeletonRowsWidget
				rows={5}
				icon={48}
				side={150}
				isBordered
			/>
		</CardWidget>
	</>
);

Skeleton.displayName = "Tasks.Skeleton";

export const Tasks = { Summary, List, Runs, Skeleton }