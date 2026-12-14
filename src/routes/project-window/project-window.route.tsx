import clsx from "clsx";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import projectWindowStyles from "./project-window.module.scss";
import { islandApi } from "@/api/island.api";
import { mediaApi, pageMediaOf } from "@/api/media.api";
import { projectWindowApi } from "@/api/project-window.api";
import { projectsApi } from "@/api/projects.api";
import { realtimeApi } from "@/api/realtime.api";
import { windowApi } from "@/api/window.api";
import { ApiError } from "@/api/http.api";
import { useAppliedTheme } from "@/hooks/applied-theme.use";
import { useComputerFeed } from "@/hooks/computer-feed.use";
import { Project } from "@/interfaces/projects.interface";
import { pickLocalized } from "@/utils/format.util";
import { projectIconPng } from "@/utils/project-icon.util";
import { ButtonWidget, SkeletonWidget, StyledTextWidget } from "@/widget";
import { getCurrentWindow } from "@tauri-apps/api/window";

const LIVE_LEASE_MS = 60_000;
const TOAST_LENGTH = 200;
const TOAST_MS = 4000;
const IS_MAC = navigator.userAgent.includes("Mac");
const MAC_INSET = 80;

type Failure = "offline" | "missing" | "signed-out" | "stopped" | "no-page";

const failureOf = (error: unknown): Failure => {
	if (error instanceof ApiError && error.status === 404) return "missing";
	if (error instanceof ApiError && (error.status === 401 || error.code === "unauthorized" || error.code === "not-signed-in")) return "signed-out";
	return "offline";
}

export const ProjectWindowRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const theme = useAppliedTheme();
	const language = i18n.language.startsWith("ru") ? "ru" : "en";
	const id = new URLSearchParams(window.location.search).get("id") ?? "";
	const [project, setProject] = useState<Project | null>(null);
	const [failure, setFailure] = useState<Failure | null>(null);
	const [url, setUrl] = useState<string | null>(null);
	const [attempt, setAttempt] = useState(0);
	const [isLoaded, setIsLoaded] = useState(false);
	const [isLive, setIsLive] = useState(false);
	const [isBusy, setIsBusy] = useState(false);
	const [toast, setToast] = useState<{ text: string; tone: "neutral" | "success" | "warning"; key: number } | null>(null);
	const frameRef = useRef<HTMLIFrameElement>(null);
	const liveLastRef = useRef(new Map<string, unknown>());
	const name = project ? pickLocalized(project.name, i18n.language) : "";
	const isRunning = project?.isRunning ?? false;
	const hasTitlebar = project?.window?.titlebar !== false;
	const hasTitlebarRef = useRef(hasTitlebar);
	hasTitlebarRef.current = hasTitlebar;
	useComputerFeed(id || null, frameRef);

	useEffect(() => {
		let isActive = true;
		setFailure(null);
		void projectsApi.get(id)
			.then(found => {
				if (!isActive) return;
				setProject(found);
				setFailure(found.isRunning ? null : "stopped");
			})
			.catch(error => isActive && setFailure(failureOf(error)));
		return () => {
			isActive = false;
		}
	}, [id, attempt]);

	useEffect(() => {
		if (!project) return;
		void getCurrentWindow().setTitle(name).catch(() => undefined);
		void projectIconPng(project).catch(() => null).then(png => png && projectWindowApi.setIcon(project.id, name, png));
	}, [project?.id, name, project?.customLogo, project?.siteLogo, project?.icon]);

	useEffect(() => {
		if (!isRunning) return;
		let isActive = true;
		let opened: string | null = null;
		void projectsApi.openPage(id).then(value => {
			if (!isActive) {
				if (value) projectsApi.closePage(value);
				return;
			}
			opened = value;
			setUrl(value);
			if (!value) setFailure("no-page");
		});
		return () => {
			isActive = false;
			if (opened) projectsApi.closePage(opened);
		}
	}, [id, isRunning, attempt]);

	useEffect(() => {
		frameRef.current?.contentWindow?.postMessage({ type: "shelly:app", theme, language }, "*");
	}, [theme, language]);

	useEffect(() => {
		if (failure) {
			const current = getCurrentWindow();
			void (IS_MAC ? current.setTitleBarStyle("visible") : current.setDecorations(true)).catch(() => undefined);
			return;
		}
		if (project) void projectWindowApi.setTitlebar(id, hasTitlebar);
	}, [id, failure, project === null, hasTitlebar]);

	const [isMaximized, setIsMaximized] = useState(false);

	useEffect(() => windowApi.onMaximizeChange(setIsMaximized), []);

	useEffect(() => {
		frameRef.current?.contentWindow?.postMessage({ type: "shelly:window", isMaximized }, "*");
	}, [isMaximized, isLoaded]);

	useEffect(() => {
		const stopControl = mediaApi.onControl(control => {
			if (control.project === id) frameRef.current?.contentWindow?.postMessage({ type: "shelly:media", action: control.action }, "*");
		});
		return () => {
			stopControl();
			mediaApi.setShelly(`window:${id}`, id, null);
		}
	}, [id]);

	useEffect(() => {
		if (!isLive) return;
		void projectsApi.watchLive(id).catch(() => undefined);
		const timer = setInterval(() => void projectsApi.watchLive(id).catch(() => undefined), LIVE_LEASE_MS);
		for (const [channel, data] of liveLastRef.current) frameRef.current?.contentWindow?.postMessage({ type: "shelly:live", channel, data }, "*");
		return () => {
			clearInterval(timer);
			projectsApi.unwatchLive(id);
		}
	}, [isLive, id]);

	useEffect(() => realtimeApi.onEvent(message => {
		if (message.event !== "project:live") return;
		const live = message.data as { project?: unknown; channel?: unknown; data?: unknown } | null;
		if (live?.project !== id || typeof live.channel !== "string") return;
		liveLastRef.current.set(live.channel, live.data);
		if (isLive) frameRef.current?.contentWindow?.postMessage({ type: "shelly:live", channel: live.channel, data: live.data }, "*");
	}), [isLive, id]);

	useEffect(() => {
		const onMessage = (event: MessageEvent) => {
			if (!frameRef.current || event.source !== frameRef.current.contentWindow) return;
			const data = event.data as { type?: unknown; text?: unknown; tone?: unknown; info?: unknown } | null;
			if (data?.type === "shelly:playing") {
				mediaApi.setShelly(`window:${id}`, id, pageMediaOf(data.info));
				return;
			}
			if (data?.type === "shelly:window") {
				const action = (event.data as { action?: unknown }).action;
				if (hasTitlebarRef.current) return;
				if (action === "drag") void getCurrentWindow().startDragging().catch(() => undefined);
				if (action === "minimize") void windowApi.minimize();
				if (action === "toggle-maximize") void windowApi.toggleMaximize();
				if (action === "close") void windowApi.close();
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
	}, [id]);

	useEffect(() => {
		if (!toast) return;
		const timer = setTimeout(() => setToast(null), TOAST_MS);
		return () => clearTimeout(timer);
	}, [toast]);

	const retry = () => {
		setUrl(null);
		setIsLoaded(false);
		setAttempt(current => current + 1);
	}

	const start = () => {
		setIsBusy(true);
		void projectsApi.setRunning(id, true)
			.then(retry)
			.catch(() => setFailure("offline"))
			.finally(() => setIsBusy(false));
	}

	const removeShortcut = () => {
		setIsBusy(true);
		void projectWindowApi.removeShortcut(id).catch(() => undefined).finally(() => void getCurrentWindow().close());
	}

	const frame: Record<string, string> = hasTitlebar ? {} : { titlebar: "0", inset: String(IS_MAC ? MAC_INSET : 0) }
	const source = url && project ? `${url}?${new URLSearchParams({ theme, language, ...frame })}` : null;

	if (failure) return (
		<div className={projectWindowStyles["project-window"]}>
			<div className={projectWindowStyles["project-window__state"]}>
				<StyledTextWidget
					size="s16"
					weight="w600"
				>
					{t(`projects.window.${failure}.title`, { name: name || id })}
				</StyledTextWidget>
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={projectWindowStyles["project-window__text"]}
				>
					{t(`projects.window.${failure}.text`)}
				</StyledTextWidget>
				<div className={projectWindowStyles["project-window__actions"]}>
					{failure === "offline" && (
						<ButtonWidget
							variant="primary"
							size="small"
							borderRadius="12px"
							text={t("projects.window.retry")}
							onClick={retry}
						/>
					)}
					{failure === "stopped" && (
						<ButtonWidget
							variant="primary"
							size="small"
							borderRadius="12px"
							text={t("projects.window.start")}
							isDisabled={isBusy}
							onClick={start}
						/>
					)}
					{failure === "missing" && (
						<ButtonWidget
							variant="primary"
							size="small"
							borderRadius="12px"
							text={t("projects.window.remove-shortcut")}
							isDisabled={isBusy}
							onClick={removeShortcut}
						/>
					)}
					{failure !== "offline" && failure !== "stopped" && (
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t("projects.window.open-shelly")}
							onClick={() => void islandApi.open(failure === "missing" ? "/projects" : `/projects/${id}`)}
						/>
					)}
				</div>
			</div>
		</div>
	);

	return (
		<div className={projectWindowStyles["project-window"]}>
			{!isLoaded && <SkeletonWidget className={projectWindowStyles["project-window__skeleton"]} />}
			{source && (
				<iframe
					key={attempt}
					ref={frameRef}
					title={name}
					sandbox="allow-scripts allow-forms"
					allow="fullscreen; autoplay"
					src={source}
					className={projectWindowStyles["project-window__frame"]}
					onLoad={() => setIsLoaded(true)}
				/>
			)}
			{toast && (
				<div
					key={toast.key}
					role="status"
					className={clsx(
						projectWindowStyles["project-window__toast"],
						{
							[projectWindowStyles[`project-window__toast--${toast.tone}`]]: toast.tone !== "neutral"
						}
					)}
				>
					{toast.text}
				</div>
			)}
		</div>
	);
}