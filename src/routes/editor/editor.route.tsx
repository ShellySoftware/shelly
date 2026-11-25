import clsx from "clsx";
import { CompletionSource } from "@codemirror/autocomplete";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import editorStyles from "./editor.module.scss";
import { useRealtimeEvent } from "@/hooks/realtime/realtime-event.use";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { useRevealOnce } from "@/hooks/reveal.use";
import { projectsApi } from "@/api/projects.api";
import { subscribe } from "@/api/tauri.api";
import { sdkApi } from "@/api/sdk.api";
import { FileEncoding, Project, ProjectFile, ProjectFileChange } from "@/interfaces/projects.interface";
import { SdkDoc } from "@/interfaces/sdk.interface";
import { Editor } from "@/routes/editor/editor.parts";
import { Projects } from "@/routes/projects/projects.parts";
import {
	ButtonWidget, CodeEditorWidget, NoticeWidget, RevealWidget, SegmentedControlWidget, StyledTextWidget, TagWidget, TooltipWidget
} from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { pickLocalized } from "@/utils/format.util";
import { codeProblems, SDK_SCOPES, sdkCompletions, sdkDocAt, sdkScopeOf } from "@/utils/project-code.util";

export const EditorRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const { id } = useParams();
	const [project, setProject] = useState<Project | null>(null);
	const [isMissing, setIsMissing] = useState(false);
	const [docs, setDocs] = useState<SdkDoc[]>([]);
	const [path, setPath] = useState(() => new URLSearchParams(window.location.search).get("file") ?? "");
	const [reveal, setReveal] = useState<{ line: number; key: number } | null>(() => {
		const line = Number(new URLSearchParams(window.location.search).get("line"));
		return line > 0 ? { line, key: 1 } : null;
	});
	const [draft, setDraft] = useState<Record<string, string | null>>({});
	const [draftEncodings, setDraftEncodings] = useState<Record<string, FileEncoding | null>>({});
	const [revision, setRevision] = useState(0);
	const [isDeploying, setIsDeploying] = useState(false);
	const [isDeployed, setIsDeployed] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [side, setSide] = useState<"docs" | "ai">("docs");
	const [bottom, setBottom] = useState<"terminal" | "logs">("terminal");
	const load = useCallback(async () => {
		const found = (await projectsApi.list()).projects.find(item => item.id === id) ?? null;
		setProject(current => current ?? found);
		setIsMissing(!found);
	}, [id]);
	const { status } = useRealtimeNode("projects", load);
	useRealtimeEvent("projects:updated", () => void load().catch(() => undefined));
	const isRevealed = useRevealOnce("editor", id, !!project);

	useEffect(() => {
		void sdkApi.docs().then(setDocs).catch(() => undefined);
	}, []);

	useEffect(() => subscribe<{ project: string; file: string; line: number }>("editor:reveal", place => {
		if (place.project !== id) return;
		setPath(place.file);
		setReveal(current => ({ line: place.line, key: (current?.key ?? 0) + 1 }));
	}), [id]);

	const settingKeys = project?.schema.map(field => field.key).join(",") ?? "";
	const pageSettingKeys = project?.schema.filter(field => field.kind !== "secret").map(field => field.key).join(",") ?? "";
	const scopes = useMemo(() => new Map(SDK_SCOPES.map(scope => {
		const own = docs.filter(doc => scope.includes(doc.module));
		const keys = scope.includes("@shelly/sdk/ui") ? pageSettingKeys : settingKeys;
		return [scope.join("+"), { docs: own, completions: sdkCompletions(own, keys ? keys.split(",") : [], i18n.language) }];
	})), [docs, settingKeys, pageSettingKeys, i18n.language]);
	const scopeOf = (path: string): { docs: SdkDoc[]; completions: CompletionSource } => scopes.get(sdkScopeOf(path).join("+")) as { docs: SdkDoc[]; completions: CompletionSource };

	if (!project || !isRevealed) {
		return (
			<main className={editorStyles.editor}>
				{isMissing || status === "error" ? <NoticeWidget tone="warning">{t(isMissing ? "editor.missing" : "projects.failed")}</NoticeWidget> : <Editor.Skeleton />}
			</main>
		);
	}

	const encodingOf = (filePath: string): FileEncoding | null => (
		filePath in draftEncodings ? draftEncodings[filePath] : project.files.find(item => item.path === filePath)?.encoding ?? null
	);
	const withEncoding = (filePath: string, content: string): ProjectFile => {
		const encoding = encodingOf(filePath);
		return encoding ? { path: filePath, content, encoding } : { path: filePath, content };
	}
	const files: ProjectFile[] = [
		...project.files.filter(file => draft[file.path] !== null).map(file => withEncoding(file.path, draft[file.path] ?? file.content)),
		...Object.entries(draft).flatMap(([added, content]) => (content !== null && !project.files.some(file => file.path === added) ? [withEncoding(added, content)] : []))
	];
	const textFiles = files.filter(item => !item.encoding);
	const changes: ProjectFileChange[] = Object.entries(draft).flatMap(([changed, content]): ProjectFileChange[] => {
		const original = project.files.find(item => item.path === changed);
		if (content === null) return original ? [{ path: changed, content: null }] : [];
		return original?.content !== content || (original?.encoding ?? null) !== encodingOf(changed) ? [withEncoding(changed, content)] : [];
	});
	const problems = codeProblems(project.id, textFiles);
	const file = files.find(item => item.path === path) ?? files[0];

	const touch = (changed: Record<string, string | null>, encodings: Record<string, FileEncoding | null> = {}) => {
		setError(null);
		setIsDeployed(false);
		setDraft(current => ({ ...current, ...changed }));
		setDraftEncodings(current => ({ ...current, ...encodings }));
	}

	const deploy = async () => {
		setIsDeploying(true);
		setError(null);
		try {
			const deployed = await projectsApi.deploy(project.id, project.version, changes);
			setProject({ ...project, ...deployed, isRunning: true, files });
			setDraft({});
			setDraftEncodings({});
			setRevision(current => current + 1);
			setIsDeployed(true);
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsDeploying(false);
		}
	}

	const deployButton = (
		<ButtonWidget
			variant="primary"
			size="small"
			borderRadius="12px"
			text={t("editor.deploy")}
			isLoading={isDeploying}
			isDisabled={changes.length === 0 || problems.length > 0}
			onClick={() => void deploy()}
		/>
	);

	return (
		<main className={clsx(
			editorStyles.editor,
			editorStyles["editor--revealed"]
		)}>
			<header className={editorStyles.bar}>
				<span
					aria-hidden
					className={editorStyles.bar__logo}
				>
					<Projects.Logo
						project={project}
						size={18}
					/>
				</span>
				<StyledTextWidget
					as="h1"
					size="s16"
					weight="w600"
				>
					{pickLocalized(project.name, i18n.language)}
				</StyledTextWidget>
				<TagWidget tone="neutral">{t("editor.version", { version: project.version })}</TagWidget>
				<span className={editorStyles.bar__actions}>
					<RevealWidget
						isOpen={changes.length > 0}
						isHorizontal
					>
						<TagWidget tone="warning">{t("editor.changed", { count: changes.length })}</TagWidget>
					</RevealWidget>
					<RevealWidget
						isOpen={isDeployed}
						isHorizontal
					>
						<TagWidget
							tone="success"
							hasDot
						>
							{t("editor.deployed", { version: project.version })}
						</TagWidget>
					</RevealWidget>
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						text={t("editor.reset")}
						isDisabled={changes.length === 0 || isDeploying}
						onClick={() => {
							setError(null);
							setDraft({});
							setDraftEncodings({});
							setRevision(current => current + 1);
						}}
					/>
					{changes.length > 0 && problems.length > 0 ? <TooltipWidget text={t("editor.blocked")}>{deployButton}</TooltipWidget> : deployButton}
				</span>
			</header>
			<div className={editorStyles.body}>
				<Editor.Files
					files={files}
					active={file?.path ?? ""}
					changed={changes.map(change => change.path)}
					onOpen={setPath}
					onAdd={added => {
						touch({ [added]: "" }, { [added]: null });
						setPath(added);
					}}
					onRename={renames => {
						touch(
							Object.fromEntries(renames.flatMap(([from, to]) => [[from, null], [to, files.find(item => item.path === from)?.content ?? ""]])),
							Object.fromEntries(renames.map(([from, to]) => [to, encodingOf(from)]))
						);
						const moved = renames.find(([from]) => from === file?.path);
						if (moved) setPath(moved[1]);
					}}
					onDelete={removed => touch(Object.fromEntries(removed.map(item => [item, null])))}
				/>
				<div className={editorStyles.center}>
					<div className={editorStyles.center__editor}>
						{file?.encoding && <Editor.Binary file={file} />}
						{file && !file.encoding && (
							<CodeEditorWidget
								path={file.path}
								content={file.content}
								original={project.files.find(item => item.path === file.path)?.content ?? ""}
								revision={revision}
								label={t("editor.content", { path: file.path })}
								reveal={file.path === path ? reveal : null}
								completions={scopeOf(file.path).completions}
								hover={text => {
									const doc = sdkDocAt(scopeOf(file.path).docs, text);
									return doc ? { title: doc.signature, text: pickLocalized(doc.summary, i18n.language) } : null;
								}}
								onChange={content => touch({ [file.path]: content })}
							/>
						)}
					</div>
					<RevealWidget isOpen={problems.length > 0 || !!error}>
						<div className={editorStyles.center__error}>
							<NoticeWidget>{error ?? problems.map(problem => t(`editor.problems.${problem}`, { id: project.id })).join(" ")}</NoticeWidget>
						</div>
					</RevealWidget>
					<section className={editorStyles.logs}>
						<div className={editorStyles.logs__tabs}>
							<SegmentedControlWidget
								label={t("editor.bottom.label")}
								size="small"
								options={[{ value: "terminal", label: t("editor.bottom.terminal") }, { value: "logs", label: t("editor.bottom.logs") }]}
								value={bottom}
								onChange={setBottom}
							/>
						</div>
						<div className={clsx(
							editorStyles.side__panel,
							{
								[editorStyles["side__panel--hidden"]]: bottom !== "terminal"
							}
						)}>
							<Editor.Terminal
								project={project.id}
								files={textFiles}
							/>
						</div>
						{bottom === "logs" && <Editor.Logs logs={project.logs} />}
					</section>
				</div>
				<aside className={editorStyles.side}>
					<SegmentedControlWidget
						label={t("editor.side.label")}
						options={[{ value: "docs", label: t("editor.side.docs") }, { value: "ai", label: t("editor.side.ai") }]}
						value={side}
						onChange={setSide}
					/>
					<div className={clsx(
						editorStyles.side__panel,
						{
							[editorStyles["side__panel--hidden"]]: side !== "docs"
						}
					)}>
						<Editor.Docs docs={docs} />
					</div>
					<div className={clsx(
						editorStyles.side__panel,
						{
							[editorStyles["side__panel--hidden"]]: side !== "ai"
						}
					)}>
						<Editor.Ai
							project={project.id}
							files={textFiles}
							onApply={applied => {
								const snapshot = draft;
								const encodings = draftEncodings;
								touch(Object.fromEntries(applied.map(change => [change.path, change.content])), Object.fromEntries(applied.map(change => [change.path, null])));
								setPath(applied.find(change => change.content !== null)?.path ?? path);
								setRevision(current => current + 1);
								return () => {
									setDraft(snapshot);
									setDraftEncodings(encodings);
									setRevision(current => current + 1);
								}
							}}
						/>
					</div>
				</aside>
			</div>
		</main>
	);
}