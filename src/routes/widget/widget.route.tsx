import clsx from "clsx";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import widgetStyles from "./widget.module.scss";
import { mediaApi, pageMediaOf } from "@/api/media.api";
import { projectsApi } from "@/api/projects.api";
import { realtimeApi } from "@/api/realtime.api";
import { PlacedWidget, WidgetGlass, widgetsApi } from "@/api/widgets.api";
import { useAppliedTheme } from "@/hooks/applied-theme.use";
import { useComputerFeed } from "@/hooks/computer-feed.use";

const LIVE_LEASE_MS = 60_000;

const GLYPHS = {
	grip: <><circle cx="9" cy="7" r="1.4" /><circle cx="15" cy="7" r="1.4" /><circle cx="9" cy="12" r="1.4" /><circle cx="15" cy="12" r="1.4" /><circle cx="9" cy="17" r="1.4" /><circle cx="15" cy="17" r="1.4" /></>,
	pin: <path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7" />,
	close: <path d="M6 6l12 12M18 6 6 18" />
}

const Glyph: React.FC<{ name: keyof typeof GLYPHS }> = ({ name }) => (
	<svg
		viewBox="0 0 24 24"
		fill={name === "grip" ? "currentColor" : "none"}
		stroke={name === "grip" ? "none" : "currentColor"}
		strokeWidth="2"
		strokeLinecap="round"
		strokeLinejoin="round"
	>
		{GLYPHS[name]}
	</svg>
);

export const WidgetRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const theme = useAppliedTheme();
	const language = i18n.language.startsWith("ru") ? "ru" : "en";
	const key = new URLSearchParams(window.location.search).get("key") ?? "";
	const [placed, setPlaced] = useState<PlacedWidget | null>(null);
	const [url, setUrl] = useState<string | null>(null);
	const [isMissing, setIsMissing] = useState(false);
	const [isLive, setIsLive] = useState(false);
	const frameRef = useRef<HTMLIFrameElement>(null);
	const liveLastRef = useRef(new Map<string, unknown>());
	const [hint, setHint] = useState<string | null>(null);
	const [isOver, setIsOver] = useState(false);
	const [opacity, setOpacity] = useState<number | null>(null);
	const [glass, setGlass] = useState<WidgetGlass | null>(null);
	const [isServerReady, setIsServerReady] = useState(false);

	useEffect(() => {
		if (isServerReady) return;
		let isActive = true;
		void realtimeApi.isConnected().then(value => {
			if (isActive && value) setIsServerReady(true);
		});
		const stop = realtimeApi.onState(value => {
			if (value) setIsServerReady(true);
		});
		return () => {
			isActive = false;
			stop();
		}
	}, [isServerReady]);

	useEffect(() => {
		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame(() => widgetsApi.painted(key));
		});
		return () => cancelAnimationFrame(frame);
	}, [key]);

	useEffect(() => widgetsApi.onHover(value => {
		setIsOver(value);
		if (!value) setHint(null);
	}), []);
	const lastHintRef = useRef("");

	const showHint = (text: string) => {
		lastHintRef.current = text;
		setHint(text);
	}

	useEffect(() => {
		document.documentElement.style.background = "transparent";
		document.body.style.background = "transparent";
		void widgetsApi.get(key).then(value => {
			setPlaced(value);
			if (!value) setIsMissing(true);
		});
		return widgetsApi.onChanged(list => setPlaced(list.find(item => item.key === key) ?? null));
	}, [key]);

	const project = placed?.project ?? null;
	const projectRef = useRef(project);
	projectRef.current = project;
	useComputerFeed(project, frameRef);

	useEffect(() => {
		if (!project) return;
		const stopControl = mediaApi.onControl(control => {
			if (control.project === project) frameRef.current?.contentWindow?.postMessage({ type: "shelly:media", action: control.action }, "*");
		});
		return () => {
			stopControl();
			mediaApi.setShelly(`widget:${key}`, project, null);
		}
	}, [key, project]);

	useEffect(() => {
		if (!project) return;
		let isActive = true;
		let opened: string | null = null;
		void projectsApi.openPage(project).then(value => {
			if (!isActive) {
				if (value) projectsApi.closePage(value);
				return;
			}
			opened = value;
			setUrl(value);
			setIsMissing(!value);
		});
		return () => {
			isActive = false;
			if (opened) projectsApi.closePage(opened);
		}
	}, [project]);

	const widgetId = placed?.widget ?? null;

	useEffect(() => {
		if (!project || !widgetId) return;
		let isActive = true;
		void projectsApi.get(project).then(value => {
			if (isActive) setOpacity(value.widgets?.find(item => item.id === widgetId)?.glass ?? null);
		}).catch(() => undefined);
		return () => {
			isActive = false;
		}
	}, [project, widgetId]);

	useEffect(() => {
		let isActive = true;
		void widgetsApi.setGlass(key, opacity !== null).then(value => {
			if (isActive) setGlass(opacity !== null ? value : null);
		}).catch(() => undefined);
		return () => {
			isActive = false;
		}
	}, [key, opacity]);

	useEffect(() => {
		frameRef.current?.contentWindow?.postMessage({ type: "shelly:app", theme, language }, "*");
	}, [theme, language]);

	useEffect(() => {
		if (!isLive || !project) return;
		void projectsApi.watchLive(project).catch(() => undefined);
		const timer = setInterval(() => void projectsApi.watchLive(project).catch(() => undefined), LIVE_LEASE_MS);
		for (const [channel, data] of liveLastRef.current) frameRef.current?.contentWindow?.postMessage({ type: "shelly:live", channel, data }, "*");
		return () => {
			clearInterval(timer);
			projectsApi.unwatchLive(project);
		}
	}, [isLive, project]);

	useEffect(() => realtimeApi.onEvent(message => {
		if (message.event !== "project:live") return;
		const live = message.data as { project?: unknown; channel?: unknown; data?: unknown } | null;
		if (live?.project !== project || typeof live.channel !== "string") return;
		liveLastRef.current.set(live.channel, live.data);
		if (isLive) frameRef.current?.contentWindow?.postMessage({ type: "shelly:live", channel: live.channel, data: live.data }, "*");
	}), [isLive, project]);

	useEffect(() => {
		const onMessage = (event: MessageEvent) => {
			if (!frameRef.current || event.source !== frameRef.current.contentWindow) return;
			const data = event.data as { type?: unknown; info?: unknown } | null;
			if (data?.type === "shelly:playing" && projectRef.current) mediaApi.setShelly(`widget:${key}`, projectRef.current, pageMediaOf(data.info));
			if (data?.type === "shelly:live-start" || data?.type === "shelly:live-stop") setIsLive(data.type === "shelly:live-start");
		}
		window.addEventListener("message", onMessage);
		return () => window.removeEventListener("message", onMessage);
	}, []);

	const pinText = t(placed?.isOnTop ? "widgets.unpin" : "widgets.pin");
	const source = placed && url && isServerReady ? `${url}${placed.page}?${new URLSearchParams({ theme, language })}` : null;

	return (
		<div
			className={clsx(
				widgetStyles.widget,
				{
					[widgetStyles["widget--over"]]: isOver
				}
			)}
		>
			{glass && opacity !== null && (
				<div
					className={widgetStyles.widget__glass}
					style={{
						borderRadius: glass.radius,
						backgroundColor: `rgba(var(--base-color-bg-secondary-rgb), ${glass.isBlurred ? opacity : 1})`
					}}
				/>
			)}
			{source ? (
				<iframe
					ref={frameRef}
					title={placed?.widget ?? ""}
					sandbox="allow-scripts allow-forms"
					allow="autoplay"
					src={source}
					className={widgetStyles.widget__frame}
				/>
			) : isMissing && (
				<div className={widgetStyles.widget__empty}>{t("widgets.unavailable")}</div>
			)}
			<div
				className={widgetStyles.widget__bar}
				onPointerLeave={() => setHint(null)}
			>
				<span
					className={clsx(
						widgetStyles.widget__hint,
						{
							[widgetStyles["widget__hint--shown"]]: hint !== null
						}
					)}
					aria-hidden
				>
					<span className={widgetStyles.widget__hintText}>{hint ?? lastHintRef.current}</span>
				</span>
				<span
					data-tauri-drag-region
					aria-label={t("widgets.move")}
					className={widgetStyles.widget__grip}
					onPointerEnter={() => showHint(t("widgets.move"))}
				>
					<Glyph name="grip" />
				</span>
				<button
					type="button"
					aria-label={pinText}
					className={clsx(
						widgetStyles.widget__button,
						{
							[widgetStyles["widget__button--active"]]: !!placed?.isOnTop
						}
					)}
					onPointerEnter={() => showHint(pinText)}
					onClick={() => {
						if (!placed) return;
						void widgetsApi.setOnTop(placed.key, !placed.isOnTop).catch(() => undefined);
						showHint(t(placed.isOnTop ? "widgets.pin" : "widgets.unpin"));
					}}
				>
					<Glyph name="pin" />
				</button>
				<button
					type="button"
					aria-label={t("widgets.remove")}
					className={widgetStyles.widget__button}
					onPointerEnter={() => showHint(t("widgets.remove"))}
					onClick={() => void widgetsApi.remove(key).catch(() => undefined)}
				>
					<Glyph name="close" />
				</button>
			</div>
		</div>
	);
}