import clsx from "clsx";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ExternalIcon } from "@/assets/icons/custom";
import projectsStyles from "../projects.module.scss";
import { mediaApi, pageMediaOf } from "@/api/media.api";
import { projectWindowApi } from "@/api/project-window.api";
import { projectsApi } from "@/api/projects.api";
import { PlacedWidget, widgetsApi } from "@/api/widgets.api";
import { useAppliedTheme } from "@/hooks/applied-theme.use";
import { useComputerFeed } from "@/hooks/computer-feed.use";
import { useRealtimeEvent } from "@/hooks/realtime/realtime-event.use";
import { Project } from "@/interfaces/projects.interface";
import { ButtonWidget, CardWidget, CrossfadeWidget, RevealWidget, SkeletonWidget, StyledTextWidget, TagWidget, ToggleSwitchWidget } from "@/widget";
import { pickLocalized } from "@/utils/format.util";
import { projectInterface } from "@/utils/project-code.util";
import { projectIconPng } from "@/utils/project-icon.util";
import { Empty, Note, Row } from "@/routes/projects/parts/common.parts";

const TOAST_LENGTH = 200;
const PLATFORM = /Windows/i.test(navigator.userAgent) ? "windows" : /Mac/i.test(navigator.userAgent) ? "mac" : "linux";
const TOAST_MS = 4000;
const LIVE_LEASE_MS = 60_000;

const PUBLIC_EXAMPLE = `[permissions]
public = true`;

export const Interface: React.FC<{
	project: Project;
	isSwitching: boolean;
	onSite: (isPublic: boolean) => void;
	onSiteFiles: (isOpen: boolean) => void;
	onEditor: () => void;
}> = ({ project, isSwitching, onSite, onSiteFiles, onEditor }) => {
	const { t, i18n } = useTranslation();
	const [reloads, setReloads] = useState(0);
	const [loaded, setLoaded] = useState(-1);
	const [address, setAddress] = useState<{ project: string; url: string | null } | null>(null);
	const [copied, setCopied] = useState(false);
	const [isExampleCopied, setIsExampleCopied] = useState(false);
	const siteAddress = project.site.addresses[0] ?? null;
	const asksPublic = project.permissions.some(permission => permission.kind === "public");
	const frameRef = useRef<HTMLIFrameElement>(null);
	const theme = useAppliedTheme();
	const language = i18n.language.startsWith("ru") ? "ru" : "en";
	const page = projectInterface(project);
	const [toast, setToast] = useState<{ text: string; tone: "neutral" | "success" | "warning"; key: number } | null>(null);
	const [isLive, setIsLive] = useState(false);
	const [placed, setPlaced] = useState<PlacedWidget[]>([]);
	const [hasShortcut, setHasShortcut] = useState(false);
	const [isShortcutBusy, setIsShortcutBusy] = useState(false);
	const ownWindow = project.window ?? null;
	const projectIdRef = useRef(project.id);
	projectIdRef.current = project.id;
	const liveLastRef = useRef(new Map<string, unknown>());
	const opened = address?.project === project.id ? address : null;
	const source = opened?.url ? `${opened.url}?${new URLSearchParams({ theme, language })}` : null;
	const fallback = opened && !opened.url ? page : null;
	useComputerFeed(project.id, frameRef);

	useEffect(() => {
		if (!project.isRunning) return;
		let isActive = true;
		let openedUrl: string | null = null;
		void projectsApi.openPage(project.id).then(url => {
			if (!isActive) {
				if (url) projectsApi.closePage(url);
				return;
			}
			openedUrl = url;
			setAddress({ project: project.id, url });
		});
		return () => {
			isActive = false;
			if (openedUrl) projectsApi.closePage(openedUrl);
		}
	}, [project.id, project.isRunning]);

	useEffect(() => {
		frameRef.current?.contentWindow?.postMessage({ type: "shelly:app", theme, language }, "*");
	}, [theme, language]);

	useEffect(() => {
		const id = project.id;
		const stopControl = mediaApi.onControl(control => {
			if (control.project === id) frameRef.current?.contentWindow?.postMessage({ type: "shelly:media", action: control.action }, "*");
		});
		return () => {
			stopControl();
			mediaApi.setShelly("main", id, null);
		}
	}, [project.id, source, reloads]);

	useEffect(() => {
		if (!ownWindow) return;
		void projectWindowApi.hasShortcut(project.id).then(setHasShortcut);
	}, [project.id, ownWindow]);

	const toggleShortcut = () => {
		setIsShortcutBusy(true);
		const name = pickLocalized(project.name, i18n.language);
		const done = hasShortcut
			? projectWindowApi.removeShortcut(project.id).then(() => false)
			: projectIconPng(project).then(png => {
				if (!png) throw new Error("icon");
				return projectWindowApi.createShortcut(project.id, name, png, ownWindow);
			}).then(() => true);
		void done
			.then(setHasShortcut)
			.catch(() => setToast({ text: t("projects.window.shortcut-failed"), tone: "warning", key: Date.now() }))
			.finally(() => setIsShortcutBusy(false));
	}

	useEffect(() => {
		void widgetsApi.list().then(setPlaced);
		return widgetsApi.onChanged(setPlaced);
	}, []);

	useEffect(() => {
		liveLastRef.current = new Map();
		setIsLive(false);
	}, [project.id, source]);

	useEffect(() => {
		if (!isLive) return;
		const id = project.id;
		void projectsApi.watchLive(id).catch(() => undefined);
		const timer = setInterval(() => void projectsApi.watchLive(id).catch(() => undefined), LIVE_LEASE_MS);
		for (const [channel, data] of liveLastRef.current) frameRef.current?.contentWindow?.postMessage({ type: "shelly:live", channel, data }, "*");
		return () => {
			clearInterval(timer);
			projectsApi.unwatchLive(id);
		}
	}, [isLive, project.id]);

	useRealtimeEvent("project:live", raw => {
		const live = raw as { project?: unknown; channel?: unknown; data?: unknown } | null;
		if (live?.project !== project.id || typeof live.channel !== "string") return;
		liveLastRef.current.set(live.channel, live.data);
		if (isLive) frameRef.current?.contentWindow?.postMessage({ type: "shelly:live", channel: live.channel, data: live.data }, "*");
	});

	useEffect(() => {
		const onMessage = (event: MessageEvent) => {
			if (!frameRef.current || event.source !== frameRef.current.contentWindow) return;
			const data = event.data as { type?: unknown; text?: unknown; tone?: unknown; info?: unknown } | null;
			if (data?.type === "shelly:playing") {
				mediaApi.setShelly("main", projectIdRef.current, pageMediaOf(data.info));
				return;
			}
			if (data?.type === "shelly:live-start" || data?.type === "shelly:live-stop") {
				setIsLive(data.type === "shelly:live-start");
				return;
			}
			if (data?.type !== "shelly:toast" || typeof data.text !== "string" || !data.text.trim()) return;
			const tone = data.tone === "success" || data.tone === "warning" ? data.tone : "neutral";
			setToast({ text: data.text.trim().slice(0, TOAST_LENGTH), tone, key: Date.now() });
		}
		window.addEventListener("message", onMessage);
		return () => window.removeEventListener("message", onMessage);
	}, []);

	useEffect(() => {
		if (!toast) return;
		const timer = setTimeout(() => setToast(null), TOAST_MS);
		return () => clearTimeout(timer);
	}, [toast]);

	return (
		<CardWidget
			title={t("projects.interface.title")}
			className={projectsStyles.projects__wide}
			action={page === null ? undefined : (
				<div className={projectsStyles.frame__actions}>
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						icon={ExternalIcon}
						text={t("projects.interface.browser")}
						isDisabled={!project.isRunning}
						onClick={() => void projectsApi.openInBrowser(project.id, theme, language).catch(() => undefined)}
					/>
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						text={t("projects.interface.reload")}
						isDisabled={!project.isRunning}
						onClick={() => setReloads(current => current + 1)}
					/>
				</div>
			)}
		>
			<CrossfadeWidget swapKey={project.isRunning && (!opened || source || fallback) ? "frame" : "stopped"}>
				{project.isRunning && (!opened || source || fallback) ? (
					<div className={projectsStyles.frame}>
						{(loaded !== reloads || !opened) && (
							<SkeletonWidget
								rounded="12px"
								className={projectsStyles.frame__skeleton}
							/>
						)}
						{opened && (
							<iframe
								key={reloads}
								ref={frameRef}
								title={t("projects.interface.frame", { name: pickLocalized(project.name, i18n.language) })}
								sandbox="allow-scripts allow-forms"
								allow="fullscreen; autoplay"
								{...(source ? { src: source } : { srcDoc: fallback ?? "" })}
								className={clsx(
									projectsStyles.frame__page,
									{
										[projectsStyles["frame__page--loaded"]]: loaded === reloads
									}
								)}
								onLoad={() => setLoaded(reloads)}
							/>
						)}
					</div>
				) : <Empty>{t(page === null ? "projects.interface.none" : "projects.interface.stopped")}</Empty>}
			</CrossfadeWidget>
			<div
				className={clsx(
					projectsStyles.rows,
					projectsStyles["rows--site"]
				)}
			>
				<Row
					title={t("projects.site.title")}
					text={project.site.isPublic && siteAddress ? siteAddress : t(asksPublic ? "projects.site.closed" : "projects.site.not-declared")}
					isTextMonospace={project.site.isPublic && !!siteAddress}
					side={(
						<>
							<RevealWidget
								isOpen={project.site.isPublic && !!siteAddress}
								isHorizontal
							>
								<span className={projectsStyles.row__side}>
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										text={t(copied ? "projects.site.copied" : "projects.site.copy")}
										onClick={() => siteAddress && void navigator.clipboard.writeText(siteAddress).then(() => {
											setCopied(true);
											setTimeout(() => setCopied(false), 1500);
										})}
									/>
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										icon={ExternalIcon}
										text={t("projects.site.open")}
										onClick={() => siteAddress && void projectsApi.openSite(siteAddress).catch(() => undefined)}
									/>
								</span>
							</RevealWidget>
							{!asksPublic && !project.site.isPublic ? (
								<ToggleSwitchWidget
									label={t("projects.site.title")}
									isChecked={false}
									isDisabled
									onChange={() => undefined}
								/>
							) : (
								<ToggleSwitchWidget
									label={t("projects.site.title")}
									isChecked={project.site.isPublic}
									isDisabled={isSwitching}
									onChange={onSite}
								/>
							)}
						</>
					)}
				/>
				<RevealWidget isOpen={project.site.isPublic}>
					<div className={projectsStyles.site__more}>
						<Row
							title={t("projects.site.files")}
							text={t(project.site.areFilesOpen ? "projects.site.files-open" : "projects.site.files-closed")}
							side={(
								<>
									<RevealWidget
										isOpen={project.site.areFilesOpen}
										isHorizontal
									>
										<TagWidget tone="warning">{t("projects.site.files-tag")}</TagWidget>
									</RevealWidget>
									<ToggleSwitchWidget
										label={t("projects.site.files")}
										isChecked={project.site.areFilesOpen}
										isDisabled={isSwitching}
										onChange={onSiteFiles}
									/>
								</>
							)}
						/>
					</div>
				</RevealWidget>
			</div>
			<RevealWidget isOpen={!asksPublic && !project.site.isPublic}>
				<div className={projectsStyles.site__help}>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={projectsStyles.row__text}
					>
						{t("projects.site.declare-hint")}
					</StyledTextWidget>
					<pre className={projectsStyles.schema}>{PUBLIC_EXAMPLE}</pre>
					<div className={projectsStyles.site__actions}>
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t(isExampleCopied ? "projects.site.copied" : "projects.site.copy-example")}
							onClick={() => void navigator.clipboard.writeText(PUBLIC_EXAMPLE).then(() => {
								setIsExampleCopied(true);
								setTimeout(() => setIsExampleCopied(false), 1500);
							})}
						/>
						<ButtonWidget
							variant="primary"
							size="small"
							borderRadius="12px"
							icon={ExternalIcon}
							text={t("projects.site.to-editor")}
							onClick={onEditor}
						/>
					</div>
				</div>
			</RevealWidget>
			{ownWindow && (
				<div
					className={clsx(
						projectsStyles.rows,
						projectsStyles["rows--site"]
					)}
				>
					<Row
						title={t("projects.window.title")}
						text={t(hasShortcut ? `projects.window.with-shortcut-${PLATFORM}` : "projects.window.text", { width: ownWindow.width, height: ownWindow.height })}
						side={(
							<>
								<ButtonWidget
									variant="secondary"
									size="small"
									borderRadius="12px"
									text={t(hasShortcut ? "projects.window.shortcut-remove" : "projects.window.shortcut")}
									isDisabled={isShortcutBusy}
									onClick={toggleShortcut}
								/>
								<ButtonWidget
									variant="secondary"
									size="small"
									borderRadius="12px"
									icon={ExternalIcon}
									text={t("projects.window.open")}
									onClick={() => void projectWindowApi.open(project.id, ownWindow).catch(() => undefined)}
								/>
							</>
						)}
					/>
				</div>
			)}
			{(project.widgets ?? []).length > 0 && (
				<div
					className={clsx(
						projectsStyles.rows,
						projectsStyles["rows--site"]
					)}
				>
					{(project.widgets ?? []).map(widget => {
						const own = placed.find(item => item.project === project.id && item.widget === widget.id) ?? null;
						return (
							<Row
								key={widget.id}
								title={pickLocalized(widget.name, i18n.language)}
								text={t(own ? "projects.widgets.placed" : "projects.widgets.size", { width: widget.size.width, height: widget.size.height })}
								side={(
									<>
										{own && (
											<ButtonWidget
												variant="secondary"
												size="small"
												borderRadius="12px"
												text={t("projects.widgets.reload")}
												isDisabled={!project.isRunning}
												onClick={() => void widgetsApi.reload(own.key, project.id).catch(() => undefined)}
											/>
										)}
										<ButtonWidget
											variant="secondary"
											size="small"
											borderRadius="12px"
											text={t(own ? "projects.widgets.remove" : "projects.widgets.add")}
											isDisabled={!own && !project.isRunning}
											onClick={() => void (own ? widgetsApi.remove(own.key) : widgetsApi.add(project.id, widget)).catch(() => undefined)}
										/>
									</>
								)}
							/>
						);
					})}
				</div>
			)}
			<RevealWidget isOpen={!!toast}>
				{toast && (
					<div
						role="status"
						className={clsx(
							projectsStyles.toast,
							projectsStyles[`toast--${toast.tone}`]
						)}
					>
						{toast.text}
					</div>
				)}
			</RevealWidget>
			{(page !== null || project.site.isPublic) && <Note>{t(project.site.isPublic ? "projects.site.note" : "projects.interface.note")}</Note>}
		</CardWidget>
	);
}

Interface.displayName = "Projects.Interface";