import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { mediaApi, pageMediaOf } from "@/api/media.api";
import { projectsApi } from "@/api/projects.api";
import { useAppliedTheme } from "@/hooks/applied-theme.use";
import { useComputerFeed } from "@/hooks/computer-feed.use";
import { useRealtimeEvent } from "@/hooks/realtime/realtime-event.use";

export type ProjectPageToastTone = "neutral" | "success" | "warning";

export interface ProjectPageToast {
	text: string;
	tone: ProjectPageToastTone;
	key: number;
}

export interface ProjectPageOptions {
	isEnabled: boolean;
	mediaSlot: string;
	frameKey?: string | number;
	openKey?: number;
}

export interface ProjectPage {
	opened: { url: string | null } | null;
	toast: ProjectPageToast | null;
	showToast: (text: string, tone: ProjectPageToastTone) => void;
}

type Frame = React.RefObject<HTMLIFrameElement | null>;

const LIVE_LEASE_MS = 60_000;
const TOAST_LENGTH = 200;
const TOAST_MS = 4000;

const post = (frameRef: Frame, message: Record<string, unknown>) => {
	frameRef.current?.contentWindow?.postMessage(message, "*");
}

export const useProjectPage = (project: string | null, frameRef: Frame, { isEnabled, mediaSlot, frameKey = "", openKey = 0 }: ProjectPageOptions): ProjectPage => {
	const { i18n } = useTranslation();
	const theme = useAppliedTheme();
	const language = i18n.language.startsWith("ru") ? "ru" : "en";
	const [opened, setOpened] = useState<{ key: string; url: string | null } | null>(null);
	const [isLive, setIsLive] = useState(false);
	const [toast, setToast] = useState<ProjectPageToast | null>(null);
	const liveLastRef = useRef(new Map<string, unknown>());
	const targetRef = useRef({ project, mediaSlot });
	targetRef.current = { project, mediaSlot };
	const openedKey = `${project ?? ""}|${openKey}`;
	const current = opened?.key === openedKey ? opened : null;
	const url = current?.url ?? null;
	useComputerFeed(project, frameRef);

	useEffect(() => {
		if (!project || !isEnabled) return;
		let isActive = true;
		let value: string | null = null;
		void projectsApi.openPage(project).then(found => {
			if (!isActive) {
				if (found) projectsApi.closePage(found);
				return;
			}
			value = found;
			setOpened({ key: openedKey, url: found });
		});
		return () => {
			isActive = false;
			if (value) projectsApi.closePage(value);
		}
	}, [project, isEnabled, openedKey]);

	useEffect(() => {
		post(frameRef, { type: "shelly:app", theme, language });
	}, [theme, language]);

	useEffect(() => {
		if (!project) return;
		const stopControl = mediaApi.onControl(control => {
			if (control.project === project) post(frameRef, { type: "shelly:media", action: control.action });
		});
		return () => {
			stopControl();
			mediaApi.setShelly(mediaSlot, project, null);
		}
	}, [project, mediaSlot, url, frameKey]);

	useEffect(() => {
		liveLastRef.current = new Map();
		setIsLive(false);
	}, [project, url, frameKey]);

	useEffect(() => {
		if (!isLive || !project) return;
		const watch = () => void projectsApi.watchLive(project).catch(() => undefined);
		watch();
		const timer = setInterval(watch, LIVE_LEASE_MS);
		for (const [channel, data] of liveLastRef.current) post(frameRef, { type: "shelly:live", channel, data });
		return () => {
			clearInterval(timer);
			projectsApi.unwatchLive(project);
		}
	}, [isLive, project]);

	useRealtimeEvent("project:live", raw => {
		const live = raw as { project?: unknown; channel?: unknown; data?: unknown } | null;
		if (!project || live?.project !== project || typeof live.channel !== "string") return;
		liveLastRef.current.set(live.channel, live.data);
		if (isLive) post(frameRef, { type: "shelly:live", channel: live.channel, data: live.data });
	});

	useEffect(() => {
		const onMessage = (event: MessageEvent) => {
			if (!frameRef.current || event.source !== frameRef.current.contentWindow) return;
			const data = event.data as { type?: unknown; text?: unknown; tone?: unknown; info?: unknown } | null;
			const target = targetRef.current;
			if (data?.type === "shelly:playing") {
				if (target.project) mediaApi.setShelly(target.mediaSlot, target.project, pageMediaOf(data.info));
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
	}, [frameRef]);

	useEffect(() => {
		if (!toast) return;
		const timer = setTimeout(() => setToast(null), TOAST_MS);
		return () => clearTimeout(timer);
	}, [toast]);

	const showToast = (text: string, tone: ProjectPageToastTone) => setToast({ text, tone, key: Date.now() });

	return { opened: current, toast, showToast }
}