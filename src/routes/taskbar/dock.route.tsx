import clsx from "clsx";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import dockStyles from "./dock.module.scss";
import { popupSize } from "./taskbar.util";
import { DockApp, PopupKind, taskbarApi } from "@/api/taskbar.api";
import { LogoLayout } from "@/layout/logo.layout";

const MIDDLE_BUTTON = 1;
const PREVIEW_DELAY_MS = 380;

type Opened = { kind: PopupKind; id: string | null } | null;

const openPopup = (kind: PopupKind, app: DockApp | null, element: HTMLElement) => {
	const rect = element.getBoundingClientRect();
	const size = popupSize(kind, app);
	void taskbarApi.openPopup({ kind, id: app?.id ?? null, anchorX: rect.left, anchorWidth: rect.width, ...size }).catch(() => undefined);
}

const DockIcon: React.FC<{ app: DockApp; opened: Opened; onOpen: (opened: Opened) => void }> = ({ app, opened, onOpen }) => {
	const buttonRef = useRef<HTMLButtonElement>(null);
	const timerRef = useRef<number | null>(null);
	const hasWindows = app.windows.length > 0;

	const stopTimer = () => {
		if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		timerRef.current = null;
	}

	useEffect(() => stopTimer, []);

	const showPreview = () => {
		if (!buttonRef.current || !hasWindows) return;
		onOpen({ kind: "preview", id: app.id });
		openPopup("preview", app, buttonRef.current);
	}

	const enter = () => {
		stopTimer();
		if (!hasWindows) return;
		if (opened?.kind === "preview") showPreview();
		else timerRef.current = window.setTimeout(showPreview, PREVIEW_DELAY_MS);
	}

	const leave = () => stopTimer();

	const open = (event: React.MouseEvent) => {
		stopTimer();
		if (opened) void taskbarApi.closePopup();
		if (event.button === MIDDLE_BUTTON || event.shiftKey) void taskbarApi.launch(app.id);
		else void taskbarApi.activate(app.id);
	}

	return (
		<button
			ref={buttonRef}
			type="button"
			aria-label={app.name}
			className={clsx(
				dockStyles.dock__app,
				{
					[dockStyles["dock__app--open"]]: opened?.id === app.id
				}
			)}
			onMouseEnter={enter}
			onMouseLeave={leave}
			onClick={open}
			onAuxClick={event => event.button === MIDDLE_BUTTON && open(event)}
			onMouseDown={event => event.button === MIDDLE_BUTTON && event.preventDefault()}
			onContextMenu={event => {
				event.preventDefault();
				stopTimer();
				if (!buttonRef.current) return;
				onOpen({ kind: "menu", id: app.id });
				openPopup("menu", app, buttonRef.current);
			}}
		>
			{app.icon ? (
				<img
					src={app.icon}
					alt=""
					draggable={false}
					className={dockStyles.dock__icon}
				/>
			) : (
				<span className={dockStyles.dock__letter}>{app.name.slice(0, 1).toUpperCase()}</span>
			)}
			{hasWindows && (
				<i className={clsx(
					dockStyles.dock__dot,
					{
						[dockStyles["dock__dot--active"]]: app.isActive
					}
				)} />
			)}
		</button>
	);
}

export const DockRoute: React.FC = () => {
	const { t } = useTranslation();
	const [apps, setApps] = useState<DockApp[]>([]);
	const [opened, setOpened] = useState<Opened>(null);
	const shellyRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		document.documentElement.style.background = "transparent";
		document.body.style.background = "transparent";
	}, []);

	useEffect(() => {
		void taskbarApi.apps().then(setApps).catch(() => undefined);
		const stopApps = taskbarApi.onApps(setApps);
		const stopClosed = taskbarApi.onPopupClosed(() => setOpened(null));
		return () => {
			stopApps();
			stopClosed();
		}
	}, []);

	return (
		<div
			className={dockStyles.dock}
			onMouseDown={event => {
				if (opened && opened.kind !== "preview" && event.button !== 2) void taskbarApi.closePopup();
			}}
		>
			<div className={dockStyles.dock__bar}>
				<button
					ref={shellyRef}
					type="button"
					aria-label={t("taskbar.dock.open")}
					className={dockStyles.dock__shelly}
					onClick={() => void taskbarApi.shellyAction("open")}
					onContextMenu={event => {
						event.preventDefault();
						if (!shellyRef.current) return;
						setOpened({ kind: "shelly", id: null });
						openPopup("shelly", null, shellyRef.current);
					}}
				>
					<LogoLayout />
				</button>
				{apps.length > 0 && <span className={dockStyles.dock__divider} />}
				{apps.map(app => (
					<DockIcon
						key={app.id}
						app={app}
						opened={opened}
						onOpen={setOpened}
					/>
				))}
			</div>
		</div>
	);
}