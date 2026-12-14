import clsx from "clsx";
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AGENT_NAMES, AgentFigure, agentText, agentTime, useAgents } from "./agent.parts";
import islandStyles from "./island.module.scss";
import { PauseIcon, PlayIcon, PlayNextIcon, PlayPreviousIcon } from "@/assets/icons/iconly/bold";
import { IslandDock, IslandNotice, islandApi } from "@/api/island.api";
import { FILES_MEDIA_SOURCE, MediaAction, mediaApi, NowPlaying } from "@/api/media.api";
import { overviewApi } from "@/api/overview.api";
import { realtimeApi } from "@/api/realtime.api";
import { serverApi } from "@/api/server.api";
import { Overview, OverviewProject } from "@/interfaces/overview.interface";
import { NAUTILUS } from "@/layout/logo.layout";
import { PROJECT_ICONS } from "@/routes/projects/parts/common.parts";
import { formatBytes, pickLocalized } from "@/utils/format.util";

const REFRESH_MS = 30_000;
const OPEN_DELAY_MS = 120;
const CLOSE_DELAY_MS = 320;
const PULSE_MS = 5_000;
const NOTICE_MS = 6_000;
const NOTICE_LIMIT = 3;
const PROJECT_LIMIT = 5;
const HIT_PADDING = 4;

type PulseTone = "danger" | "success" | "warning" | "neutral"

type Pulse = { key: number; text: string; tone: PulseTone; label?: string }

const NOTICE_TONES: Record<IslandNotice["kind"], PulseTone> = {
	snapshot: "success",
	disk: "warning",
	project: "neutral",
	"sign-in": "neutral",
	update: "success"
}

const MEDIA_GLYPHS: Record<"previous" | "next" | "play" | "pause", React.FC<{ size?: number }>> = {
	previous: PlayPreviousIcon,
	next: PlayNextIcon,
	play: PlayIcon,
	pause: PauseIcon
}

const clock = (seconds: number): string => {
	const whole = Math.max(0, Math.floor(seconds));
	const hours = Math.floor(whole / 3600);
	const minutes = Math.floor((whole % 3600) / 60);
	const rest = String(whole % 60).padStart(2, "0");
	return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

const BAR_WEIGHTS = [0.6, 0.95, 1, 0.75];
const BAR_RISE = [0.7, 0.55, 0.6, 0.65];
const BAR_FALL = [0.16, 0.12, 0.1, 0.14];
const BAR_FLOOR = 0.18;
const LEVEL_STALE_MS = 1000;
const PEAK_FLOOR = 0.04;
const PEAK_DECAY = 0.996;

const Bars: React.FC<{ isPlaying: boolean; isSystem: boolean }> = ({ isPlaying, isSystem }) => {
	const barsRef = useRef<(HTMLElement | null)[]>([]);
	const [isLive, setIsLive] = useState(false);

	useEffect(() => {
		const heights = BAR_WEIGHTS.map(() => BAR_FLOOR);
		let level = 0;
		let peak = PEAK_FLOOR;
		let heardAt = 0;
		let frame = 0;
		const stop = mediaApi.onLevel(value => {
			level = value;
			heardAt = Date.now();
			if (value > 0) setIsLive(true);
		});
		const draw = () => {
			const isFresh = Date.now() - heardAt < LEVEL_STALE_MS;
			peak = Math.max(PEAK_FLOOR, level, peak * PEAK_DECAY);
			const loud = isFresh ? Math.pow(Math.min(1, level / peak), 1.4) : 0;
			BAR_WEIGHTS.forEach((weight, index) => {
				const wobble = 0.85 + 0.15 * Math.sin(Date.now() / (140 + index * 37) + index);
				const target = Math.max(BAR_FLOOR, Math.min(1, loud * weight * wobble));
				const speed = target > heights[index] ? BAR_RISE[index] : BAR_FALL[index];
				heights[index] += (target - heights[index]) * speed;
				const bar = barsRef.current[index];
				if (bar) bar.style.transform = `scaleY(${heights[index].toFixed(3)})`;
			});
			frame = requestAnimationFrame(draw);
		}
		frame = requestAnimationFrame(draw);
		return () => {
			cancelAnimationFrame(frame);
			stop();
		}
	}, []);

	return (
		<span
			className={clsx(
				islandStyles.island__bars,
				{
					[islandStyles["island__bars--live"]]: isLive,
					[islandStyles["island__bars--paused"]]: !isPlaying && !isLive,
					[islandStyles["island__bars--system"]]: isSystem
				}
			)}
		>
			{BAR_WEIGHTS.map((weight, index) => (
				<i
					key={weight}
					ref={element => {
						barsRef.current[index] = element;
					}}
				/>
			))}
		</span>
	);
}

const Cover: React.FC<{ playing: NowPlaying; isLarge?: boolean }> = ({ playing, isLarge = false }) => (
	<span
		className={clsx(
			islandStyles.island__cover,
			{
				[islandStyles["island__cover--system"]]: playing.source === "system",
				[islandStyles["island__cover--large"]]: isLarge
			}
		)}
	>
		{playing.cover && (
			<img
				src={playing.cover}
				alt=""
				draggable={false}
			/>
		)}
	</span>
);

const MediaButton: React.FC<{ action: MediaAction; glyph: keyof typeof MEDIA_GLYPHS; label: string; isMain?: boolean }> = ({ action, glyph, label, isMain = false }) => {
	const Icon = MEDIA_GLYPHS[glyph];

	return (
		<button
			type="button"
			aria-label={label}
			className={clsx(
				islandStyles.island__mediaButton,
				{
					[islandStyles["island__mediaButton--main"]]: isMain
				}
			)}
			onClick={() => mediaApi.control(action)}
		>
			<Icon size={isMain ? 20 : 18} />
		</button>
	);
}

const percent = (used: number, total: number): number => (total > 0 ? Math.round((used / total) * 100) : 0);

const sortProjects = (projects: OverviewProject[]): OverviewProject[] => [...projects].sort((first, second) => Number(second.isFailing) - Number(first.isFailing) || Number(second.isRunning) - Number(first.isRunning));

const ProjectLogo: React.FC<{ project: OverviewProject }> = ({ project }) => {
	const Icon = PROJECT_ICONS[project.icon];

	return project.logo ? (
		<img
			src={project.logo}
			alt=""
			draggable={false}
			className={islandStyles.island__projectIcon}
		/>
	) : (
		<span className={clsx(
			islandStyles.island__projectIcon,
			islandStyles["island__projectIcon--plain"]
		)}>
			<Icon size={14} />
		</span>
	);
}

const Meter: React.FC<{ label: string; used: number; total: number; language: string }> = ({ label, used, total, language }) => (
	<div className={islandStyles.island__meter}>
		<div className={islandStyles.island__meterHead}>
			<span>{label}</span>
			<span>{percent(used, total)}%</span>
		</div>
		<div className={islandStyles.island__meterTrack}>
			<i style={{ width: `${percent(used, total)}%` }} />
		</div>
		<span className={islandStyles.island__meterText}>{formatBytes(used, language)} / {formatBytes(total, language)}</span>
	</div>
);

export const IslandRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const [overview, setOverview] = useState<Overview | null>(null);
	const [isLoaded, setIsLoaded] = useState(false);
	const [isConnected, setIsConnected] = useState(true);
	const [address, setAddress] = useState<string | null>(null);
	const [isOpen, setIsOpen] = useState(false);
	const [pulse, setPulse] = useState<Pulse | null>(null);
	const [dock, setDock] = useState<IslandDock | null>(null);
	const [playing, setPlaying] = useState<{ value: NowPlaying; at: number } | null>(null);
	const [now, setNow] = useState(Date.now());
	const capsuleRef = useRef<HTMLButtonElement>(null);
	const panelRef = useRef<HTMLDivElement>(null);
	const isOpenRef = useRef(false);
	const connectedRef = useRef<boolean | null>(null);
	const timerRef = useRef<number>(0);
	const isSuppressedRef = useRef(false);
	const pulseTimerRef = useRef<number>(0);

	const queueRef = useRef<{ pulse: Omit<Pulse, "key">; duration: number }[]>([]);

	const nextPulse = useCallback(() => {
		const next = queueRef.current.shift();
		if (!next) {
			pulseTimerRef.current = 0;
			setPulse(null);
			return;
		}
		setPulse({ ...next.pulse, key: Date.now() });
		pulseTimerRef.current = window.setTimeout(nextPulse, next.duration);
	}, []);

	const showPulse = useCallback((text: string, tone: PulseTone, label?: string, duration = PULSE_MS) => {
		queueRef.current.push({ pulse: { text, tone, label }, duration });
		if (queueRef.current.length === 1 && !pulseTimerRef.current) nextPulse();
	}, [nextPulse]);

	useEffect(() => islandApi.onNotice(notices => {
		if (notices.length > NOTICE_LIMIT) {
			showPulse(t("island.pulse.many", { count: notices.length }), "neutral", undefined, NOTICE_MS);
			return;
		}
		for (const notice of notices) showPulse(notice.text, notice.isAlert && notice.kind === "project" ? "danger" : NOTICE_TONES[notice.kind] ?? "neutral", notice.title, NOTICE_MS);
	}), [showPulse, t]);

	const load = useCallback(() => {
		void Promise.all([
			overviewApi.get().then(value => value, () => null),
			serverApi.address().catch(() => null)
		]).then(([value, nextAddress]) => {
			setOverview(value);
			setAddress(nextAddress);
			setIsLoaded(true);
		});
	}, []);

	useEffect(() => {
		document.documentElement.style.background = "transparent";
		document.body.style.background = "transparent";
		load();
		const refresh = window.setInterval(load, REFRESH_MS);
		const stopEvents = realtimeApi.onEvent(message => {
			if (message.event === "projects:updated") load();
		});
		void realtimeApi.isConnected().then(value => {
			connectedRef.current = value;
			setIsConnected(value);
		});
		const stopState = realtimeApi.onState(value => {
			const previous = connectedRef.current;
			connectedRef.current = value;
			setIsConnected(value);
			if (value && previous === false) {
				showPulse(t("island.pulse.back"), "success");
				load();
			}
		});
		return () => {
			window.clearInterval(refresh);
			window.clearTimeout(pulseTimerRef.current);
			stopEvents();
			stopState();
		}
	}, [load, showPulse, t]);

	useEffect(() => {
		const take = (value: NowPlaying | null) => setPlaying(value ? { value, at: Date.now() } : null);
		void mediaApi.now().then(take);
		return mediaApi.onChanged(take);
	}, []);

	useEffect(() => {
		if (!isOpen || !playing?.value.isPlaying) return;
		const timer = window.setInterval(() => setNow(Date.now()), 500);
		return () => window.clearInterval(timer);
	}, [isOpen, playing]);

	useEffect(() => {
		void islandApi.dock().then(setDock);
		return islandApi.onDock(setDock);
	}, []);

	const isDocked = dock !== null;

	useEffect(() => {
		if (!isDocked) return;
		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame(() => islandApi.painted());
		});
		return () => cancelAnimationFrame(frame);
	}, [isDocked]);

	useLayoutEffect(() => {
		if (!dock || dock.edge === "screen") return;
		document.documentElement.setAttribute("data-theme", dock.isLight ? "light" : "dark");
	}, [dock]);

	useEffect(() => islandApi.onHover(isInside => {
		if (!isInside) isSuppressedRef.current = false;
		if (isInside && isSuppressedRef.current) return;
		window.clearTimeout(timerRef.current);
		timerRef.current = window.setTimeout(() => {
			setIsOpen(isInside);
			if (isInside) load();
		}, isInside ? OPEN_DELAY_MS : CLOSE_DELAY_MS);
	}), [load]);

	const reportHit = useCallback(() => {
		const capsule = capsuleRef.current?.getBoundingClientRect();
		if (!capsule) return;
		const panel = isOpenRef.current ? panelRef.current?.getBoundingClientRect() : undefined;
		const left = Math.min(capsule.left, panel?.left ?? capsule.left);
		const right = Math.max(capsule.right, panel?.right ?? capsule.right);
		const top = Math.min(capsule.top, panel?.top ?? capsule.top);
		const bottom = Math.max(capsule.bottom, panel?.bottom ?? capsule.bottom);
		void islandApi.hit({ x: left - HIT_PADDING, y: top - HIT_PADDING, width: right - left + HIT_PADDING * 2, height: bottom - top + HIT_PADDING * 2 });
	}, []);

	useLayoutEffect(() => {
		isOpenRef.current = isOpen;
		reportHit();
	}, [isOpen, dock, reportHit]);

	useEffect(() => {
		const observer = new ResizeObserver(reportHit);
		if (capsuleRef.current) observer.observe(capsuleRef.current);
		if (panelRef.current) observer.observe(panelRef.current);
		return () => observer.disconnect();
	}, [dock, reportHit]);

	const projects = overview?.projects ?? [];
	const failingCount = projects.filter(project => project.isFailing).length;
	const isOnline = !!overview && isConnected;
	const tone = !isLoaded ? "waiting" : !isOnline ? "offline" : failingCount > 0 ? "failing" : "online";
	const memory = overview ? percent(overview.memory.usedBytes, overview.memory.totalBytes) : null;
	const statusText = tone === "waiting" ? t("island.status.waiting")
		: tone === "offline" ? t("island.status.offline")
		: tone === "failing" ? t("island.status.failing", { count: failingCount })
		: t("island.status.online");
	const media = playing?.value ?? null;
	const { agents, lead, now: agentsNow } = useAgents();
	const shownAgent = lead && (lead.state === "asking" || !pulse) ? lead : null;
	const leadText = shownAgent ? agentText(shownAgent, t) : null;
	const projectName = (id: string | null): string | null => {
		if (id === FILES_MEDIA_SOURCE) return t("files.title");
		const found = projects.find(project => project.id === id);
		return found ? pickLocalized(found.name, i18n.language) : null;
	}
	const position = media?.position === null || media?.position === undefined || !playing ? null
		: Math.min(media.duration ?? Infinity, media.position + (media.isPlaying ? Math.max(0, now - playing.at) / 1000 : 0));
	const menubarTitle = shownAgent && leadText ? `${AGENT_NAMES[shownAgent.agent]}: ${leadText}` : pulse ? [pulse.label, pulse.text].filter(Boolean).join(": ") : media ? media.title : tone === "online" && memory !== null ? t("island.memory-short", { value: memory }) : statusText;
	const isMenubar = dock?.edge === "menubar";

	useEffect(() => {
		if (isMenubar) islandApi.title(menubarTitle);
	}, [isMenubar, menubarTitle]);

	const openMain = (path?: string) => {
		window.clearTimeout(timerRef.current);
		isSuppressedRef.current = true;
		setIsOpen(false);
		void islandApi.open(path);
	}

	const edge = dock?.edge ?? "screen";
	const isVertical = edge === "left" || edge === "right";

	if (!dock) return <div className={islandStyles.island} />;

	return (
		<div
			className={clsx(
				islandStyles.island,
				islandStyles[`island--${edge}`],
				islandStyles[`island--${dock?.side ?? "center"}`]
			)}
			style={{ "--island-bar": `${dock?.bar || 48}px` } as React.CSSProperties}
		>
			<div
				className={clsx(
					islandStyles.island__body,
					{
						[islandStyles["island__body--open"]]: isOpen
					}
				)}
			>
				<button
					ref={capsuleRef}
					hidden={isMenubar}
					type="button"
					className={clsx(
						islandStyles.island__capsule,
						{
							[islandStyles["island__capsule--pulse"]]: !!pulse,
							[islandStyles["island__capsule--ask"]]: shownAgent?.state === "asking"
						}
					)}
					onClick={() => openMain()}
				>
					{shownAgent ? (
						<>
							<AgentFigure agent={shownAgent} />
							{!isVertical && (
								<>
									<span
										key={`${shownAgent.key}-${shownAgent.state}`}
										className={clsx(
											islandStyles.island__status,
											islandStyles.island__agentText,
											islandStyles[`island__agentText--${shownAgent.state}`]
										)}
									>
										{leadText}
									</span>
									{shownAgent.state === "working" && <span className={islandStyles.island__muted}>{agentTime(shownAgent, agentsNow)}</span>}
									{shownAgent.state === "done" && shownAgent.project && <span className={islandStyles.island__muted}>· {shownAgent.project}</span>}
									{agents.length > 1 && <span className={islandStyles.island__muted}>+{agents.length - 1}</span>}
								</>
							)}
						</>
					) : media && !pulse ? <Cover playing={media} /> : <span className={islandStyles.island__logo}>
						<svg
							viewBox="0 0 64 64"
							fill="none"
							stroke="currentColor"
							strokeWidth="5"
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							{NAUTILUS.map(path => <path key={path} d={path} />)}
						</svg>
					</span>}
					{shownAgent ? null : media && !pulse ? (
						isVertical ? (
							<Bars
								isPlaying={media.isPlaying}
								isSystem={media.source === "system"}
							/>
						) : (
							<>
								<span className={islandStyles.island__status}>{media.title}</span>
								{media.source === "system" && media.app && <span className={islandStyles.island__muted}>· {media.app}</span>}
								<Bars
									isPlaying={media.isPlaying}
									isSystem={media.source === "system"}
								/>
							</>
						)
					) : isVertical ? (
						<>
							<span className={clsx(
								islandStyles.island__dot,
								islandStyles[`island__dot--${tone}`]
							)} />
							{memory !== null && isOnline && <span className={islandStyles.island__muted}>{memory}%</span>}
						</>
					) : pulse ? (
						<span
							key={pulse.key}
							className={clsx(
								islandStyles.island__pulse,
								islandStyles[`island__pulse--${pulse.tone}`]
							)}
						>
							{pulse.label && <b className={islandStyles.island__pulseLabel}>{pulse.label}</b>}
							{pulse.text}
						</span>
					) : (
						<>
							<span className={clsx(
								islandStyles.island__dot,
								islandStyles[`island__dot--${tone}`]
							)} />
							<span className={islandStyles.island__status}>{statusText}</span>
							{memory !== null && isOnline && (
								<>
									<span className={islandStyles.island__separator} />
									<span className={islandStyles.island__muted}>{t("island.memory-short", { value: memory })}</span>
								</>
							)}
						</>
					)}
				</button>
				<div
					ref={panelRef}
					className={islandStyles.island__panel}
					aria-hidden={!isOpen}
				>
					{agents.length > 0 && (
						<div className={islandStyles.island__card}>
							<div className={islandStyles.island__cardHead}>
								<span>{t("island.agents.title")}</span>
							</div>
							{agents.map(agent => (
								<div
									key={agent.key}
									className={clsx(
										islandStyles.island__agent,
										{
											[islandStyles["island__agent--ask"]]: agent.state === "asking"
										}
									)}
								>
									<AgentFigure agent={agent} />
									<span className={islandStyles.island__agentBody}>
										<b>{AGENT_NAMES[agent.agent]}</b>
										<span className={islandStyles.island__muted}>{[agent.project, agentText(agent, t)].filter(Boolean).join(" · ")}</span>
									</span>
									<span className={islandStyles.island__muted}>{agentTime(agent, agentsNow)}</span>
								</div>
							))}
						</div>
					)}
					{media && (
						<div className={islandStyles.island__card}>
							<div className={islandStyles.island__now}>
								<Cover
									playing={media}
									isLarge
								/>
								<div className={islandStyles.island__serverText}>
									<span className={islandStyles.island__nowTitle}>{media.title}</span>
									<span className={islandStyles.island__muted}>
										{[media.subtitle, media.source === "system" ? media.app : projectName(media.project)].filter(Boolean).join(" · ")}
									</span>
								</div>
							</div>
							{media.duration !== null && position !== null && (
								<div className={islandStyles.island__progress}>
									<div className={islandStyles.island__meterTrack}>
										<i style={{ width: `${Math.min(100, (position / media.duration) * 100)}%` }} />
									</div>
									<div className={islandStyles.island__meterHead}>
										<span>{clock(position)}</span>
										<span>{clock(media.duration)}</span>
									</div>
								</div>
							)}
							<div className={islandStyles.island__media}>
								<MediaButton
									action="previous"
									glyph="previous"
									label={t("island.media.previous")}
								/>
								<MediaButton
									action="toggle"
									glyph={media.isPlaying ? "pause" : "play"}
									label={t(media.isPlaying ? "island.media.pause" : "island.media.play")}
									isMain
								/>
								<MediaButton
									action="next"
									glyph="next"
									label={t("island.media.next")}
								/>
							</div>
						</div>
					)}
					<div className={islandStyles.island__card}>
						<div className={islandStyles.island__server}>
							<span className={clsx(
								islandStyles.island__dot,
								islandStyles[`island__dot--${tone}`]
							)} />
							<div className={islandStyles.island__serverText}>
								<span className={islandStyles.island__title}>
									{statusText}
									{edge !== "screen" && <span className={islandStyles.island__beta}>BETA</span>}
								</span>
								<span className={islandStyles.island__muted}>{address ?? t("island.no-server")}</span>
							</div>
						</div>
						{overview && (
							<div className={islandStyles.island__meters}>
								<Meter
									label={t("island.memory")}
									used={overview.memory.usedBytes}
									total={overview.memory.totalBytes}
									language={i18n.language}
								/>
								<Meter
									label={t("island.disk")}
									used={overview.stats.usedBytes}
									total={overview.stats.totalBytes}
									language={i18n.language}
								/>
							</div>
						)}
					</div>
					{projects.length > 0 && (
						<div className={islandStyles.island__card}>
							<div className={islandStyles.island__cardHead}>
								<span>{t("island.projects")}</span>
								<span className={islandStyles.island__muted}>{t("island.running", { count: projects.filter(project => project.isRunning).length, total: projects.length })}</span>
							</div>
							{sortProjects(projects).slice(0, PROJECT_LIMIT).map(project => (
								<button
									key={project.id}
									type="button"
									className={islandStyles.island__project}
									onClick={() => openMain(`/projects/${project.id}`)}
								>
									<ProjectLogo project={project} />
									<span className={islandStyles.island__projectName}>{pickLocalized(project.name, i18n.language)}</span>
									<span className={clsx(
										islandStyles.island__projectState,
										{
											[islandStyles["island__projectState--failing"]]: project.isFailing,
											[islandStyles["island__projectState--stopped"]]: !project.isFailing && !project.isRunning
										}
									)}>
										{project.isFailing ? t("island.state.failing") : project.isRunning ? t("island.state.running") : t("island.state.stopped")}
									</span>
								</button>
							))}
						</div>
					)}
					<button
						type="button"
						className={islandStyles.island__open}
						onClick={() => openMain()}
					>
						{t("island.open")}
					</button>
				</div>
			</div>
		</div>
	);
}