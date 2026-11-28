import clsx from "clsx";
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import editorStyles from "./editor.module.scss";
import { gitApi } from "@/api/git.api";
import { EditorRemote } from "@/routes/editor/editor-remote.part";
import { GitChange, GitCommit, GitCommitFiles, GitStatus } from "@/interfaces/git.interface";
import { ButtonWidget, CrossfadeWidget, LoaderSpinnerWidget, NoticeWidget, RevealWidget, StyledTextWidget, TagWidget, TextAreaWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { formatRelative } from "@/utils/format.util";
import { GitGraphRow, gitGraph } from "@/utils/git-graph.util";

const LANE_PX = 14;
const ROW_PX = 44;
const DOT_RADIUS = 4;
const LANE_COLORS = ["var(--base-color-accent)", "#2F80ED", "#16A34A", "#D97706", "#9333EA", "#0891B2"];

const laneX = (lane: number): number => LANE_PX / 2 + lane * LANE_PX;
const colorOf = (lane: number): string => LANE_COLORS[lane % LANE_COLORS.length];

const Changes: React.FC<{ changes: GitChange[] }> = ({ changes }) => {
	const { t } = useTranslation();
	return (
		<ul className={editorStyles.git__changes}>
			{changes.map(change => (
				<li
					key={change.path}
					className={editorStyles.git__change}
				>
					<span
						className={clsx(
							editorStyles.git__kind,
							editorStyles[`git__kind--${change.kind}`]
						)}
						title={t(`editor.git.kinds.${change.kind}`)}
					>
						{t(`editor.git.letters.${change.kind}`)}
					</span>
					<span className={editorStyles.git__path}>{change.path}</span>
				</li>
			))}
		</ul>
	);
}

const GraphCell: React.FC<{ row: GitGraphRow; width: number }> = ({ row, width }) => {
	const middle = ROW_PX / 2;
	const curve = (from: number, to: number, y1: number, y2: number) => (
		from === to
			? `M${laneX(from)} ${y1}V${y2}`
			: `M${laneX(from)} ${y1}C${laneX(from)} ${(y1 + y2) / 2} ${laneX(to)} ${(y1 + y2) / 2} ${laneX(to)} ${y2}`
	);
	return (
		<svg
			aria-hidden
			width={width * LANE_PX}
			height={ROW_PX}
			className={editorStyles.git__graph}
		>
			{row.top.map(([from, to]) => (
				<path
					key={`t${from}-${to}`}
					d={curve(from, to, 0, middle)}
					stroke={colorOf(from)}
				/>
			))}
			{row.bottom.map(([from, to]) => (
				<path
					key={`b${from}-${to}`}
					d={curve(from, to, middle, ROW_PX)}
					stroke={colorOf(to)}
				/>
			))}
			<circle
				cx={laneX(row.lane)}
				cy={middle}
				r={DOT_RADIUS}
				fill={colorOf(row.lane)}
			/>
		</svg>
	);
}

export const EditorGit: React.FC<{ project: string; isOffline: boolean; refreshKey: string; onPulled: () => void }> = ({ project, isOffline, refreshKey, onPulled }) => {
	const { t, i18n } = useTranslation();
	const [status, setStatus] = useState<GitStatus | null>(null);
	const [commits, setCommits] = useState<GitCommit[] | null>(null);
	const [message, setMessage] = useState("");
	const [isCommitting, setIsCommitting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [opened, setOpened] = useState<string | null>(null);
	const [details, setDetails] = useState<Record<string, GitCommitFiles>>({});

	const load = useCallback(async () => {
		try {
			const [loadedStatus, loadedCommits] = await Promise.all([gitApi.status(project), gitApi.log(project)]);
			setStatus(loadedStatus);
			setCommits(loadedCommits);
			setError(null);
		} catch (caught) {
			setError(errorMessage(caught));
		}
	}, [project]);

	useEffect(() => {
		if (!isOffline) void load();
	}, [load, isOffline, refreshKey]);

	const commit = async () => {
		setIsCommitting(true);
		setError(null);
		try {
			await gitApi.commit(project, message.trim());
			setMessage("");
			await load();
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsCommitting(false);
		}
	}

	const toggle = (hash: string) => {
		setOpened(current => (current === hash ? null : hash));
		if (!details[hash]) void gitApi.commitFiles(project, hash).then(files => setDetails(current => ({ ...current, [hash]: files }))).catch(() => undefined);
	}

	if (isOffline) return <NoticeWidget tone="warning">{t("editor.git.offline")}</NoticeWidget>;

	const graph = gitGraph(commits ?? []);
	const changes = status?.changes ?? [];

	return (
		<CrossfadeWidget
			swapKey={status && commits ? "ready" : "loading"}
			className={editorStyles.git__frame}
		>
			{!(status && commits) ? (
				<div className={editorStyles.git__loading}>
					{error ? (
						<NoticeWidget>{error}</NoticeWidget>
					) : (
						<LoaderSpinnerWidget
							size={20}
							borderWidth={2}
						/>
					)}
				</div>
			) : (
				<div className={editorStyles.git}>
					<EditorRemote
						project={project}
						status={status}
						onStatus={setStatus}
						onPulled={() => {
							onPulled();
							void load();
						}}
					/>
					<div className={editorStyles.git__head}>
						<StyledTextWidget
							size="s14"
							weight="w600"
						>
							{t("editor.git.changes")}
						</StyledTextWidget>
						<TagWidget tone="neutral">{status.branch}</TagWidget>
					</div>
					<CrossfadeWidget swapKey={changes.length > 0 ? "changes" : "clean"}>
						{changes.length > 0 ? (
							<Changes changes={changes} />
						) : (
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={editorStyles.doc__text}
							>
								{t("editor.git.clean")}
							</StyledTextWidget>
						)}
					</CrossfadeWidget>
					<form
						className={editorStyles.ai__form}
						onSubmit={event => {
							event.preventDefault();
							void commit();
						}}
					>
						<TextAreaWidget
							name="message"
							rows={2}
							maxHeight={120}
							placeholder={t("editor.git.message")}
							value={message}
							onChange={event => {
								setError(null);
								setMessage(event.target.value);
							}}
						/>
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={editorStyles.doc__text}
						>
							{t("editor.git.hint")}
						</StyledTextWidget>
						<RevealWidget isOpen={!!error}>
							<NoticeWidget>{error}</NoticeWidget>
						</RevealWidget>
						<ButtonWidget
							variant="primary"
							size="small"
							borderRadius="12px"
							type="submit"
							text={t("editor.git.commit")}
							isLoading={isCommitting}
							isDisabled={!message.trim() || changes.length === 0}
						/>
					</form>
					<StyledTextWidget
						size="s14"
						weight="w600"
					>
						{t("editor.git.history")}
					</StyledTextWidget>
					<ol className={editorStyles.git__log}>
						{graph.rows.map(row => {
							const isOpened = opened === row.commit.hash;
							return (
								<li
									key={row.commit.hash}
									className={editorStyles.git__entry}
								>
									<button
										type="button"
										aria-expanded={isOpened}
										className={clsx(
											editorStyles.git__commit,
											{
												[editorStyles["git__commit--opened"]]: isOpened
											}
										)}
										onClick={() => toggle(row.commit.hash)}
									>
										<GraphCell
											row={row}
											width={graph.width}
										/>
										<span className={editorStyles.git__text}>
											<span className={editorStyles.git__subject}>
												{row.commit.refs.map(ref => (
													<span
														key={ref}
														className={editorStyles.git__ref}
													>
														{ref}
													</span>
												))}
												<span className={editorStyles.git__title}>{row.commit.subject}</span>
											</span>
											<span className={editorStyles.git__meta}>
												{`${row.commit.hash.slice(0, 7)} · ${row.commit.author} · ${formatRelative(row.commit.time, i18n.language)}`}
											</span>
										</span>
									</button>
									<RevealWidget isOpen={isOpened}>
										<div
											className={editorStyles.git__files}
											style={{ paddingLeft: graph.width * LANE_PX + 8 }}
										>
											<svg
												aria-hidden
												width={graph.width * LANE_PX}
												className={editorStyles.git__through}
											>
												{[...new Set(row.bottom.map(([, target]) => target))].map(lane => (
													<line
														key={lane}
														x1={laneX(lane)}
														x2={laneX(lane)}
														y1="0"
														y2="100%"
														stroke={colorOf(lane)}
													/>
												))}
											</svg>
											{details[row.commit.hash] ? (
												<Changes changes={details[row.commit.hash].changes} />
											) : (
												<LoaderSpinnerWidget
													size={16}
													borderWidth={2}
												/>
											)}
										</div>
									</RevealWidget>
								</li>
							);
						})}
					</ol>
				</div>
			)}
		</CrossfadeWidget>
	);
}

EditorGit.displayName = "Editor.Git";