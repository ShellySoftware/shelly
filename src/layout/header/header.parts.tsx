import clsx from "clsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { CameraIcon, CategoryIcon, DangerIcon, FolderIcon, LoginIcon, LogoutIcon, NotificationIcon, SearchIcon, SwapIcon, UploadIcon } from "@/assets/icons/iconly/bold";
import { MenuIcon, MonitorIcon, MoonIcon, PlusIcon, SunIcon } from "@/assets/icons/custom";
import headerStyles from "./header.module.scss";
import { useDropdown } from "@/hooks/base-widget/dropdown.use";
import { Theme, useTheme } from "@/hooks/theme.use";
import { notificationsApi } from "@/api/notifications.api";
import { overviewApi } from "@/api/overview.api";
import { NAVIGATION } from "@/constants/navigation.constant";
import { IconComponent } from "@/interfaces/base-widgets.interface";
import { NotificationKind, ShellyNotification } from "@/interfaces/notification.interface";
import { Overview } from "@/interfaces/overview.interface";
import { ButtonIconWidget, DropdownMenuWidget, InputSearchWidget, PopupWidget, StyledTextWidget, TagWidget, TooltipWidget } from "@/widget";
import { formatRelative, pickLocalized } from "@/utils/format.util";
import { Language, setLanguage } from "@/utils/i18n.util";

const THEME_ICONS: Record<Theme, IconComponent> = { system: MonitorIcon, light: SunIcon, dark: MoonIcon }
const NOTIFICATION_ICONS: Record<NotificationKind, IconComponent> = { snapshot: CameraIcon, disk: DangerIcon, project: FolderIcon, "sign-in": LoginIcon }
const LANGUAGES: { code: Language; name: string }[] = [{ code: "en", name: "English" }, { code: "ru", name: "Русский" }];

const Server: React.FC<{ server: string; onChangeServer: () => void }> = ({ server, onChangeServer }) => {
	const { t } = useTranslation();
	const host = server.replace(/^https?:\/\//, "");

	return (
		<DropdownMenuWidget
			variant="plain"
			label={t("header.server.label", { server: host })}
			trigger={(
				<span className={headerStyles.server}>
					<CategoryIcon size={18} />
					<StyledTextWidget
						size="s14"
						weight="w500"
						className={headerStyles.server__name}
					>
						{host}
					</StyledTextWidget>
				</span>
			)}
			items={[
				{
					content: (
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={headerStyles.menu__note}
						>
							{t("header.server.connected", { server })}
						</StyledTextWidget>
					)
				},
				{ divider: true },
				{ label: t("header.server.change"), icon: SwapIcon, onClick: onChangeServer }
			]}
		/>
	);
}

Server.displayName = "Header.Server";

const Create: React.FC = () => {
	const { t } = useTranslation();
	const soon = t("header.create.soon");

	return (
		<DropdownMenuWidget
			variant="plain"
			label={t("header.create.label")}
			trigger={(
				<span className={headerStyles.create}>
					<PlusIcon size={18} />
					<StyledTextWidget
						size="s14"
						weight="w600"
						className={headerStyles.create__text}
					>
						{t("header.create.label")}
					</StyledTextWidget>
				</span>
			)}
			items={[
				{ label: t("header.create.project"), icon: FolderIcon, disabledHint: soon, onClick: () => undefined },
				{ label: t("header.create.upload"), icon: UploadIcon, disabledHint: soon, onClick: () => undefined },
				{ label: t("header.create.snapshot"), icon: CameraIcon, disabledHint: soon, onClick: () => undefined }
			]}
		/>
	);
}

Create.displayName = "Header.Create";

const Search: React.FC = () => {
	const { t, i18n } = useTranslation();
	const navigate = useNavigate();
	const [isOpen, setIsOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [overview, setOverview] = useState<Overview | null>(null);
	const bodyRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				setIsOpen(true);
			}
		}
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, []);

	useEffect(() => {
		if (!isOpen) return;
		setQuery("");
		void overviewApi.get().then(setOverview).catch(() => undefined);
		const timer = setTimeout(() => bodyRef.current?.querySelector("input")?.focus(), 50);
		return () => clearTimeout(timer);
	}, [isOpen]);

	const groups = useMemo(() => {
		const needle = query.trim().toLowerCase();
		const matches = (text: string) => !needle || text.toLowerCase().includes(needle);
		const language = i18n.language;
		return [
			{
				key: "sections",
				items: NAVIGATION.map(item => ({ key: item.key, title: t(`navigation.${item.key}`), text: "", to: item.to, icon: CategoryIcon }))
			},
			{
				key: "projects",
				items: (overview?.projects ?? []).map(project => ({
					key: project.id, title: pickLocalized(project.name, language), text: pickLocalized(project.description, language), to: `/projects/${project.id}`, icon: FolderIcon
				}))
			},
			{
				key: "files",
				items: (overview?.recentFiles ?? []).map(file => ({
					key: file.id, title: file.name, text: formatRelative(file.modifiedAt, language), to: null, icon: UploadIcon
				}))
			}
		].map(group => ({ ...group, items: group.items.filter(item => matches(item.title) || matches(item.text)) })).filter(group => group.items.length > 0);
	}, [query, overview, t, i18n.language]);

	const open = (to: string) => {
		setIsOpen(false);
		navigate(to);
	}

	return (
		<>
			<TooltipWidget text={t("header.search.open")}>
				<ButtonIconWidget
					variant="square"
					icon={SearchIcon}
					label={t("header.search.open")}
					size={20}
					onClick={() => setIsOpen(true)}
				/>
			</TooltipWidget>
			<PopupWidget
				isOpen={isOpen}
				title={t("header.search.title")}
				closeLabel={t("header.search.close")}
				onClose={() => setIsOpen(false)}
			>
				<div
					ref={bodyRef}
					className={headerStyles.search}
				>
					<InputSearchWidget
						value={query}
						placeholder={t("header.search.placeholder")}
						clearLabel={t("header.search.clear")}
						className={headerStyles.search__input}
						onChange={setQuery}
					/>
					<div className={headerStyles.search__results}>
						{groups.length === 0 && (
							<StyledTextWidget
								size="s14"
								weight="w400"
								className={headerStyles.search__empty}
							>
								{t("header.search.empty")}
							</StyledTextWidget>
						)}
						{groups.map(group => (
							<section
								key={group.key}
								className={headerStyles.search__group}
							>
								<StyledTextWidget
									size="s12"
									weight="w500"
									className={headerStyles.search__heading}
								>
									{t(`header.search.${group.key}`)}
								</StyledTextWidget>
								{group.items.map(({ key, title, text, to, icon: Icon }) => (
									<button
										key={key}
										type="button"
										disabled={!to}
										className={headerStyles.search__item}
										onClick={() => to && open(to)}
									>
										<span
											aria-hidden
											className={headerStyles.search__icon}
										>
											<Icon size={16} />
										</span>
										<span className={headerStyles.search__body}>
											<StyledTextWidget
												size="s14"
												weight="w500"
												className={headerStyles.search__title}
											>
												{title}
											</StyledTextWidget>
											{text && (
												<StyledTextWidget
													size="s12"
													weight="w400"
													className={headerStyles.search__text}
												>
													{text}
												</StyledTextWidget>
											)}
										</span>
										{!to && (
											<TagWidget
												tone="neutral"
												isPlain
											>
												{t("header.search.soon")}
											</TagWidget>
										)}
									</button>
								))}
							</section>
						))}
					</div>
				</div>
			</PopupWidget>
		</>
	);
}

Search.displayName = "Header.Search";

const Notifications: React.FC = () => {
	const { t, i18n } = useTranslation();
	const { open, openUpward, menuStyle, ref, menuRef, toggleOpen } = useDropdown({ align: "end", matchWidth: false });
	const [notifications, setNotifications] = useState<ShellyNotification[]>([]);
	const unread = notifications.filter(notification => !notification.isRead).length;
	const label = unread > 0 ? t("header.notifications.unread", { count: unread }) : t("header.notifications.open");

	useEffect(() => {
		void notificationsApi.list().then(setNotifications).catch(() => undefined);
	}, []);

	const readAll = () => {
		setNotifications(current => current.map(notification => ({ ...notification, isRead: true })));
		void notificationsApi.readAll().catch(() => undefined);
	}

	return (
		<div
			ref={ref}
			className={headerStyles.notifications}
		>
			<TooltipWidget text={label}>
				<button
					type="button"
					aria-label={label}
					aria-haspopup="dialog"
					aria-expanded={open}
					className={clsx(headerStyles.square, { [headerStyles["square--open"]]: open })}
					onClick={toggleOpen}
				>
					<NotificationIcon size={20} />
					{unread > 0 && <span className={headerStyles.notifications__dot} />}
				</button>
			</TooltipWidget>
			{createPortal(
				<div
					ref={menuRef}
					role="dialog"
					aria-label={t("header.notifications.title")}
					className={clsx(headerStyles.panel, {
						[headerStyles["panel--up"]]: openUpward,
						[headerStyles["panel--open"]]: open
					})}
					style={menuStyle}
				>
					<div className={headerStyles.panel__header}>
						<StyledTextWidget
							size="s16"
							weight="w600"
						>
							{t("header.notifications.title")}
						</StyledTextWidget>
						<button
							type="button"
							disabled={unread === 0}
							className={headerStyles.panel__action}
							onClick={readAll}
						>
							{t("header.notifications.read-all")}
						</button>
					</div>
					{notifications.length === 0 ? (
						<StyledTextWidget
							size="s14"
							weight="w400"
							className={headerStyles.search__empty}
						>
							{t("header.notifications.empty")}
						</StyledTextWidget>
					) : (
						<ul className={headerStyles.panel__list}>
							{notifications.map(notification => {
								const Icon = NOTIFICATION_ICONS[notification.kind];
								return (
									<li
										key={notification.id}
										className={clsx(headerStyles.notification, { [headerStyles["notification--unread"]]: !notification.isRead })}
									>
										<span
											aria-hidden
											className={clsx(headerStyles.search__icon, { [headerStyles["search__icon--warning"]]: notification.kind === "disk" })}
										>
											<Icon size={16} />
										</span>
										<span className={headerStyles.search__body}>
											<StyledTextWidget
												size="s14"
												weight="w500"
												className={headerStyles.search__title}
											>
												{pickLocalized(notification.title, i18n.language)}
											</StyledTextWidget>
											<StyledTextWidget
												size="s12"
												weight="w400"
												className={headerStyles.search__text}
											>
												{pickLocalized(notification.text, i18n.language)}
											</StyledTextWidget>
										</span>
										<StyledTextWidget
											size="s12"
											weight="w400"
											className={headerStyles.notification__time}
										>
											{formatRelative(notification.at, i18n.language)}
										</StyledTextWidget>
									</li>
								);
							})}
						</ul>
					)}
				</div>,
				document.body
			)}
		</div>
	);
}

Notifications.displayName = "Header.Notifications";

const Menu: React.FC<{ onSignOut: () => void }> = ({ onSignOut }) => {
	const { t, i18n } = useTranslation();
	const { theme, setTheme } = useTheme();
	const themes: Theme[] = ["system", "light", "dark"];

	return (
		<DropdownMenuWidget
			variant="plain"
			label={t("header.menu.open")}
			trigger={(
				<span className={headerStyles.square}>
					<MenuIcon size={20} />
				</span>
			)}
			items={[
				{
					content: (
						<StyledTextWidget
							size="s12"
							weight="w500"
							className={headerStyles.menu__note}
						>
							{t("header.menu.theme")}
						</StyledTextWidget>
					)
				},
				...themes.map(option => ({
					label: t(`header.menu.themes.${option}`), icon: THEME_ICONS[option], isChecked: theme === option, isKeptOpen: true, onClick: () => setTheme(option)
				})),
				{ divider: true as const },
				{
					content: (
						<StyledTextWidget
							size="s12"
							weight="w500"
							className={headerStyles.menu__note}
						>
							{t("header.menu.language")}
						</StyledTextWidget>
					)
				},
				...LANGUAGES.map(language => ({
					label: language.name, isChecked: i18n.language === language.code, isKeptOpen: true, onClick: () => setLanguage(language.code)
				})),
				{ divider: true as const },
				{ label: t("header.menu.sign-out"), icon: LogoutIcon, isDanger: true, onClick: onSignOut }
			]}
		/>
	);
}

Menu.displayName = "Header.Menu";

export const Header = { Server, Create, Search, Notifications, Menu }