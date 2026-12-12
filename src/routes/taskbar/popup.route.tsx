import clsx from "clsx";
import { getCurrentWindow } from "@tauri-apps/api/window";
import React, { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import popupStyles from "./popup.module.scss";
import { appMenu, MenuLine, PREVIEW_LIMIT, shellyMenu } from "./taskbar.util";
import { DockApp, DockAppAction, DockShellyAction, PopupContent, taskbarApi } from "@/api/taskbar.api";

const ICONS: Record<string, React.ReactNode> = {
	new: <path d="M12 5v14M5 12h14" />,
	pin: <path d="M9 4h6l-1 6 4 3v2H6v-2l4-3zM12 15v5" />,
	unpin: <path d="M9 4h6l-1 6 4 3v2H6v-2l4-3zM12 15v5M4 4l16 16" />,
	close: <path d="M6 6l12 12M18 6 6 18" />,
	open: <path d="M4 5h16v14H4zM4 9h16" />,
	restore: <path d="M3 17h18v3H3zM7 13h10" />
}

const Glyph: React.FC<{ name: string }> = ({ name }) => (
	<svg
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		strokeWidth="2"
		strokeLinecap="round"
		strokeLinejoin="round"
		className={popupStyles.popup__glyph}
	>
		{ICONS[name]}
	</svg>
);

const AppIcon: React.FC<{ app: DockApp; className: string }> = ({ app, className }) => (
	app.icon ? (
		<img
			src={app.icon}
			alt=""
			draggable={false}
			className={className}
		/>
	) : (
		<span className={clsx(
			className,
			popupStyles.popup__letter
		)}>
			{app.name.slice(0, 1).toUpperCase()}
		</span>
	)
);

const Preview: React.FC<{ app: DockApp; thumbRefs: React.MutableRefObject<Map<string, HTMLDivElement>> }> = ({ app, thumbRefs }) => {
	const { t } = useTranslation();

	return (
		<div className={popupStyles.popup__cards}>
			{app.windows.slice(0, PREVIEW_LIMIT).map(item => (
				<div
					key={item.id}
					role="button"
					tabIndex={-1}
					className={clsx(
						popupStyles.popup__card,
						{
							[popupStyles["popup__card--active"]]: item.isActive
						}
					)}
					onClick={() => void taskbarApi.windowAction(item.id, "activate")}
				>
					<div className={popupStyles.popup__head}>
						<AppIcon
							app={app}
							className={popupStyles["popup__icon--small"]}
						/>
						<span className={popupStyles.popup__title}>{item.title}</span>
						<button
							type="button"
							aria-label={t("taskbar.preview.close")}
							className={popupStyles.popup__close}
							onClick={event => {
								event.stopPropagation();
								void taskbarApi.windowAction(item.id, "close");
							}}
						>
							<Glyph name="close" />
						</button>
					</div>
					<div
						ref={element => {
							if (element) thumbRefs.current.set(item.id, element);
							else thumbRefs.current.delete(item.id);
						}}
						className={popupStyles.popup__thumb}
					>
						<AppIcon
							app={app}
							className={popupStyles["popup__icon--large"]}
						/>
					</div>
				</div>
			))}
		</div>
	);
}

const Menu: React.FC<{ lines: MenuLine[]; app: DockApp | null; onPick: (key: string) => void }> = ({ lines, app, onPick }) => {
	const { t } = useTranslation();

	return (
		<div className={popupStyles.popup__menu}>
			{app && (
				<div className={popupStyles.popup__header}>
					<AppIcon
						app={app}
						className={popupStyles["popup__icon--medium"]}
					/>
					<span className={popupStyles.popup__names}>
						<span className={popupStyles.popup__name}>{app.name}</span>
						<span className={popupStyles.popup__count}>
							{app.windows.length > 0 ? t("taskbar.menu.windows", { count: app.windows.length }) : t("taskbar.menu.closed")}
						</span>
					</span>
				</div>
			)}
			{lines.map(line => (line.kind === "separator" ? (
				<span
					key={line.key}
					className={popupStyles.popup__separator}
				/>
			) : (
				<button
					key={line.key}
					type="button"
					className={clsx(
						popupStyles.popup__item,
						{
							[popupStyles["popup__item--danger"]]: line.isDanger
						}
					)}
					onClick={() => onPick(line.key)}
				>
					<Glyph name={line.key} />
					{line.key === "close" && app && app.windows.length > 1 ? t("taskbar.menu.close-all") : t(`taskbar.menu.${line.key}`)}
				</button>
			)))}
		</div>
	);
}

export const PopupRoute: React.FC = () => {
	const [content, setContent] = useState<PopupContent | null>(null);
	const [version, setVersion] = useState(0);
	const thumbRefs = useRef(new Map<string, HTMLDivElement>());

	useEffect(() => {
		document.documentElement.style.background = "transparent";
		document.body.style.background = "transparent";
		const stopPopup = taskbarApi.onPopup(next => {
			flushSync(() => {
				setContent(next);
				setVersion(current => current + 1);
			});
			const thumbs = next.kind === "preview" && next.app ? next.app.windows.slice(0, PREVIEW_LIMIT).flatMap(item => {
				const element = thumbRefs.current.get(item.id);
				if (!element) return [];
				const rect = element.getBoundingClientRect();
				return [{ windowId: item.id, x: rect.left, y: rect.top, width: rect.width, height: rect.height }];
			}) : [];
			void taskbarApi.popupReady(thumbs).catch(() => undefined);
		});
		const stopFocus = getCurrentWindow().onFocusChanged(({ payload: isFocused }) => {
			if (!isFocused) void taskbarApi.closePopup();
		});
		const escape = (event: KeyboardEvent) => {
			if (event.key === "Escape") void taskbarApi.closePopup();
		}
		window.addEventListener("keydown", escape);
		return () => {
			stopPopup();
			void stopFocus.then(stop => stop());
			window.removeEventListener("keydown", escape);
		}
	}, []);

	if (!content) return null;

	const pick = (key: string) => {
		if (content.kind === "shelly") void taskbarApi.shellyAction(key as DockShellyAction);
		else if (content.app) void taskbarApi.appAction(content.app.id, key as DockAppAction);
	}

	return (
		<div
			key={version}
			className={popupStyles.popup}
		>
			<div className={clsx(
				popupStyles.popup__panel,
				popupStyles[`popup__panel--${content.kind}`]
			)}>
				{content.kind === "preview" && content.app && (
					<Preview
						app={content.app}
						thumbRefs={thumbRefs}
					/>
				)}
				{content.kind === "menu" && content.app && (
					<Menu
						lines={appMenu(content.app)}
						app={content.app}
						onPick={pick}
					/>
				)}
				{content.kind === "shelly" && (
					<Menu
						lines={shellyMenu()}
						app={null}
						onPick={pick}
					/>
				)}
			</div>
		</div>
	);
}