import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import tasksStyles from "./tasks.module.scss";
import { useCachedState } from "@/hooks/cached-state.use";
import { useRealtimeEvent } from "@/hooks/realtime/realtime-event.use";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { useRevealOnce } from "@/hooks/reveal.use";
import { tasksApi } from "@/api/tasks.api";
import { Task } from "@/interfaces/tasks.interface";
import { Tasks } from "@/routes/tasks/tasks.parts";
import { ButtonWidget, CardWidget, CrossfadeWidget, NoticeWidget, PopupWidget, RevealWidget, SegmentedControlWidget, SkeletonRevealWidget, StyledTextWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { pickLocalized } from "@/utils/format.util";

type Filter = "all" | "core" | "projects" | "failed";

const FILTERS: Filter[] = ["all", "core", "projects", "failed"];

export const TasksRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const [tasks, setTasks] = useCachedState<Task[]>("tasks");
	const [filter, setFilter] = useState<Filter>("all");
	const [running, setRunning] = useState<string | null>(null);
	const [opened, setOpened] = useState<string | null>(null);
	const [params, setParams] = useSearchParams();
	const opening = params.get("open");
	const [actionError, setActionError] = useState<string | null>(null);
	const load = useCallback(async () => {
		setTasks(await tasksApi.list());
	}, []);
	const { status } = useRealtimeNode("tasks", load);
	useRealtimeEvent("tasks:updated", () => void load().catch(() => undefined));
	const isRevealed = useRevealOnce("section", "tasks", !!tasks);
	const update = (id: string, change: (task: Task) => Task) => setTasks(current => current && current.map(task => (task.id === id ? change(task) : task)));
	const shown = (tasks ?? []).filter(task => (
		filter === "all" || (filter === "core" && task.owner.kind === "core") || (filter === "projects" && task.owner.kind === "project")
		|| (filter === "failed" && task.runs[0]?.result === "failed")
	));
	const openedTask = tasks?.find(task => task.id === opened) ?? null;

	useEffect(() => {
		if (!opening || !tasks) return;
		if (tasks.some(task => task.id === opening)) setOpened(opening);
		setParams(current => {
			const next = new URLSearchParams(current);
			next.delete("open");
			return next;
		}, { replace: true });
	}, [opening, tasks]);

	const run = async (task: Task) => {
		setRunning(task.id);
		setActionError(null);
		try {
			const finished = await tasksApi.run(task.id);
			update(task.id, current => ({ ...current, runs: [finished, ...current.runs] }));
		} catch (caught) {
			setActionError(errorMessage(caught));
		} finally {
			setRunning(null);
		}
	}

	const setEnabled = async (task: Task, isEnabled: boolean) => {
		setActionError(null);
		update(task.id, current => ({ ...current, isEnabled }));
		try {
			const enabled = await tasksApi.setEnabled(task.id, isEnabled);
			update(task.id, current => ({ ...current, isEnabled: enabled }));
		} catch {
			update(task.id, current => ({ ...current, isEnabled: task.isEnabled }));
		}
	}

	return (
		<main>
			<div className={tasksStyles.tasks__hello}>
				<h1>{t("tasks.title")}</h1>
				<p>{t("tasks.subtitle")}</p>
			</div>
			<RevealWidget isOpen={status === "error" && !tasks}>
				<NoticeWidget
					tone="warning"
					action={(
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t("common.retry")}
							onClick={() => void load().catch(() => undefined)}
						/>
					)}
				>
					{t("tasks.failed")}
				</NoticeWidget>
			</RevealWidget>
			<RevealWidget isOpen={!!actionError}>
				<NoticeWidget>{actionError}</NoticeWidget>
			</RevealWidget>
			<SkeletonRevealWidget
				ready={isRevealed && !!tasks}
				skeleton={status === "error" ? null : <Tasks.Skeleton />}
			>
				{tasks && (
					<>
						<Tasks.Summary tasks={tasks} />
						<CardWidget
							title={t("tasks.list")}
							action={(
								<SegmentedControlWidget
									label={t("tasks.filter")}
									size="small"
									options={FILTERS.map(value => ({ value, label: t(`tasks.filters.${value}`) }))}
									value={filter}
									onChange={setFilter}
								/>
							)}
						>
							<CrossfadeWidget swapKey={`${filter}:${shown.length > 0 ? "list" : "empty"}`}>
								{shown.length > 0 ? (
									<Tasks.List
										tasks={shown}
										running={running}
										onOpen={task => setOpened(task.id)}
										onRun={task => void run(task).catch(() => undefined)}
										onEnable={(task, isEnabled) => void setEnabled(task, isEnabled)}
									/>
								) : (
									<StyledTextWidget
										size="s14"
										weight="w400"
										className={tasksStyles.empty}
									>
										{t("tasks.empty")}
									</StyledTextWidget>
								)}
							</CrossfadeWidget>
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={tasksStyles.note}
							>
								{t("tasks.note")}
							</StyledTextWidget>
						</CardWidget>
					</>
				)}
			</SkeletonRevealWidget>
			<PopupWidget
				isOpen={!!openedTask}
				title={openedTask ? pickLocalized(openedTask.name, i18n.language) : ""}
				subtitle={openedTask ? t("tasks.details.subtitle", { schedule: pickLocalized(openedTask.schedule, i18n.language), source: openedTask.scheduleSource }) : undefined}
				closeLabel={t("tasks.close")}
				size="wide"
				onClose={() => setOpened(null)}
			>
				{openedTask && (
					<div className={tasksStyles.popup__body}>
						<StyledTextWidget
							size="s14"
							weight="w500"
						>
							{t("tasks.details.runs")}
						</StyledTextWidget>
						<Tasks.Runs runs={openedTask.runs} />
					</div>
				)}
			</PopupWidget>
		</main>
	);
}