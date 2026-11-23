import clsx from "clsx";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import settingsStyles from "./settings.module.scss";
import { Theme, useTheme } from "@/hooks/theme.use";
import { aiApi } from "@/api/ai.api";
import { appApi, DeviceNotifications } from "@/api/app.api";
import { ExternalIcon } from "@/assets/icons/custom";
import { settingsApi } from "@/api/settings.api";
import { AiConnection, AiConnectionKind } from "@/interfaces/ai.interface";
import { NotificationKey, Session, Settings as SettingsData, SettingsSection } from "@/interfaces/settings.interface";
import {
	ButtonWidget, CardWidget, InputFloatingWidget, InputSimpleWidget, LoaderSpinnerWidget, NoticeWidget, PopupWidget, RevealWidget, SecretFieldWidget, SegmentedControlWidget,
	SkeletonHeadingWidget, SkeletonRowsWidget, SkeletonWidget, StyledTextWidget, TagWidget, ToggleSwitchWidget
} from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { formatDays, formatRelative } from "@/utils/format.util";
import { Language, setLanguage } from "@/utils/i18n.util";

const NOTIFICATIONS: NotificationKey[] = ["disk", "sign-in", "task-failed", "project-stopped", "update"];

const Sections: React.FC<{ sections: SettingsSection[] }> = ({ sections }) => {
	const { t } = useTranslation();

	return (
		<CardWidget>
			<nav
				aria-label={t("settings.sections.label")}
				className={settingsStyles.sections}
			>
				{sections.map(section => (
					<NavLink
						key={section}
						to={`/settings/${section}`}
						className={({ isActive }) => clsx(
							settingsStyles.sections__item,
							{
								[settingsStyles["sections__item--active"]]: isActive
							}
						)}
					>
						{t(`settings.sections.${section}`)}
					</NavLink>
				))}
			</nav>
		</CardWidget>
	);
}

Sections.displayName = "Settings.Sections";

const Row: React.FC<{ title: string; text?: string; children?: React.ReactNode }> = ({ title, text, children }) => (
	<div className={settingsStyles.row}>
		<span className={settingsStyles.row__body}>
			<StyledTextWidget
				size="s14"
				weight="w500"
			>
				{title}
			</StyledTextWidget>
			{text && (
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={settingsStyles.text}
				>
					{text}
				</StyledTextWidget>
			)}
		</span>
		{children && <span className={settingsStyles.row__side}>{children}</span>}
	</div>
);

Row.displayName = "Settings.Row";

const Security: React.FC<{ security: SettingsData["security"]; onCodes: () => void; isCreatingCodes: boolean }> = ({ security, onCodes, isCreatingCodes }) => {
	const { t, i18n } = useTranslation();
	const [form, setForm] = useState({ current: "", next: "", repeat: "", code: "" });
	const [error, setError] = useState<string | null>(null);
	const [isSaving, setIsSaving] = useState(false);
	const [changedAt, setChangedAt] = useState(security.passwordChangedAt);
	const [isChanged, setIsChanged] = useState(false);
	const isShort = form.next.length > 0 && form.next.length < 12;
	const isMismatch = form.repeat.length > 0 && form.repeat !== form.next;
	const isComplete = !!form.current && form.next.length >= 12 && form.repeat === form.next && /^\d{6}$/.test(form.code.trim());
	const field = (name: keyof typeof form, problem?: string) => {
		const props = {
			name,
			autoComplete: name === "current" ? "current-password" : name === "code" ? "one-time-code" : "new-password",
			placeholder: t(`settings.security.password.${name}`),
			value: form[name],
			isError: !!problem,
			errorMessage: problem,
			onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
				setError(null);
				setIsChanged(false);
				setForm({ ...form, [name]: event.target.value });
			}
		};
		return name === "code" ? <InputFloatingWidget {...props} type="text" /> : <SecretFieldWidget {...props} />;
	}

	const save = async () => {
		if (!isComplete || isSaving) return;
		setIsSaving(true);
		setError(null);
		try {
			await settingsApi.changePassword(form.current, form.next, form.code.trim());
			setForm({ current: "", next: "", repeat: "", code: "" });
			setChangedAt(Date.now());
			setIsChanged(true);
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsSaving(false);
		}
	}

	return (
		<>
			<CardWidget
				title={t("settings.security.password.title")}
				action={isChanged ? (
					<TagWidget
						tone="success"
						hasDot
					>
						{t("settings.security.password.changed")}
					</TagWidget>
				) : undefined}
			>
				<form
					className={settingsStyles.form}
					onSubmit={event => {
						event.preventDefault();
						void save();
					}}
				>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={settingsStyles.text}
					>
						{t("settings.security.password.last", { time: formatRelative(changedAt, i18n.language) })}
					</StyledTextWidget>
					{field("current")}
					{field("next", isShort ? t("settings.security.password.short") : undefined)}
					{field("repeat", isMismatch ? t("settings.security.password.mismatch") : undefined)}
					{field("code")}
					<RevealWidget isOpen={!!error}>
						<NoticeWidget>{error}</NoticeWidget>
					</RevealWidget>
					<div className={settingsStyles.form__actions}>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							type="submit"
							text={t("settings.security.password.submit")}
							isLoading={isSaving}
							isDisabled={!isComplete}
						/>
					</div>
				</form>
			</CardWidget>
			<CardWidget title={t("settings.security.codes.title")}>
				<Row
					title={t("settings.security.codes.left", { count: security.recoveryCodesLeft })}
					text={t("settings.security.codes.text")}
				>
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						text={t("settings.security.codes.create")}
						isLoading={isCreatingCodes}
						onClick={onCodes}
					/>
				</Row>
			</CardWidget>
		</>
	);
}

Security.displayName = "Settings.Security";

const Sessions: React.FC<{ sessions: Session[]; busy: string | null; onEnd: (session: Session) => void; onEndOthers: () => void }> = ({
	sessions, busy, onEnd, onEndOthers
}) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;

	return (
		<CardWidget
			title={t("settings.sessions.title")}
			action={(
				<ButtonWidget
					variant="secondary"
					size="small"
					borderRadius="12px"
					text={t("settings.sessions.end-others")}
					isLoading={busy === "others"}
					isDisabled={sessions.length < 2 || (busy !== null && busy !== "others")}
					onClick={onEndOthers}
				/>
			)}
		>
			<div className={settingsStyles.rows}>
				{sessions.map(session => (
					<Row
						key={session.id}
						title={session.device}
						text={[
							session.address,
							t("settings.sessions.created", { time: formatRelative(session.createdAt, language) }),
							session.isCurrent ? null : t("settings.sessions.seen", { time: formatRelative(session.lastSeenAt, language) })
						].filter(Boolean).join(" · ")}
					>
						{session.isCurrent ? (
							<TagWidget
								tone="success"
								hasDot
							>
								{t("settings.sessions.current")}
							</TagWidget>
						) : (
							<ButtonWidget
								variant="secondary"
								size="small"
								borderRadius="12px"
								text={t("settings.sessions.end")}
								isLoading={busy === session.id}
								isDisabled={busy !== null && busy !== session.id}
								onClick={() => onEnd(session)}
							/>
						)}
					</Row>
				))}
			</div>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={settingsStyles.note}
			>
				{t("settings.sessions.note")}
			</StyledTextWidget>
		</CardWidget>
	);
}

Sessions.displayName = "Settings.Sessions";

const GUIDE_STEPS = ["page", "scratch", "tunnel", "account", "resources", "create", "domains"] as const;

const Server: React.FC<{
	server: SettingsData["server"];
	tunnel: SettingsData["tunnel"];
	onRename: (name: string) => Promise<void>;
	onTunnel: (tunnel: SettingsData["tunnel"]) => void;
	onRestart: () => void;
}> = ({ server, tunnel, onRename, onTunnel, onRestart }) => {
	const { t, i18n } = useTranslation();
	const [name, setName] = useState(server.name);
	const [isRenaming, setIsRenaming] = useState(false);
	const [update, setUpdate] = useState<string | null>(null);
	const [isChecking, setIsChecking] = useState(false);
	const [token, setToken] = useState("");
	const [isConnecting, setIsConnecting] = useState(false);
	const [tunnelError, setTunnelError] = useState<string | null>(null);
	const [isGuideOpen, setIsGuideOpen] = useState(false);

	const rename = async () => {
		setIsRenaming(true);
		try {
			await onRename(name.trim());
		} finally {
			setIsRenaming(false);
		}
	}

	const check = async () => {
		setIsChecking(true);
		try {
			setUpdate(await settingsApi.checkUpdate());
		} finally {
			setIsChecking(false);
		}
	}

	const connect = async () => {
		setIsConnecting(true);
		setTunnelError(null);
		try {
			onTunnel(await settingsApi.connectTunnel(token));
			setToken("");
		} catch (caught) {
			setTunnelError(errorMessage(caught));
		} finally {
			setIsConnecting(false);
		}
	}

	return (
		<>
			<CardWidget title={t("settings.server.title")}>
				<div className={settingsStyles.rows}>
					<Row
						title={t("settings.server.name")}
						text={t("settings.server.name-text")}
					>
						<span className={settingsStyles.inline}>
							<InputSimpleWidget
								type="text"
								name="server-name"
								maxLength={40}
								value={name}
								onChange={event => setName(event.target.value)}
							/>
							<ButtonWidget
								variant="primary"
								borderRadius="12px"
								text={t("settings.save")}
								isLoading={isRenaming}
								isDisabled={!name.trim() || name.trim() === server.name}
								onClick={() => void rename().catch(() => undefined)}
							/>
						</span>
					</Row>
					<Row
						title={t("settings.server.address")}
						text={server.address}
					/>
					<Row
						title={t("settings.server.version", { version: server.version })}
						text={update === null ? t("settings.server.uptime", { time: formatDays(Date.now() - server.startedAt, i18n.language) }) : update === server.version ? t("settings.server.latest") : t("settings.server.available", { version: update })}
					>
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t("settings.server.check")}
							isLoading={isChecking}
							onClick={() => void check().catch(() => undefined)}
						/>
					</Row>
					<Row
						title={t("settings.server.restart")}
						text={t("settings.server.restart-text")}
					>
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t("settings.server.restart-button")}
							onClick={onRestart}
						/>
					</Row>
				</div>
			</CardWidget>
			<CardWidget
				title={t("settings.tunnel.title")}
				action={(
					<TagWidget
						tone={tunnel ? "success" : "neutral"}
						hasDot
					>
						{t(tunnel ? "settings.tunnel.connected" : "settings.tunnel.off")}
					</TagWidget>
				)}
			>
				{tunnel ? (
					<Row
						title={tunnel.account}
						text={t("settings.tunnel.text")}
					>
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t("settings.tunnel.disconnect")}
							onClick={() => {
								onTunnel(null);
								void settingsApi.disconnectTunnel().catch(() => undefined);
							}}
						/>
					</Row>
				) : (
					<form
						className={settingsStyles.form}
						onSubmit={event => {
							event.preventDefault();
							void connect();
						}}
					>
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={settingsStyles.text}
						>
							{t("settings.tunnel.hint")}
						</StyledTextWidget>
						<SecretFieldWidget
							name="tunnel-token"
							placeholder={t("settings.tunnel.token")}
							value={token}
							onChange={event => {
								setTunnelError(null);
								setToken(event.target.value);
							}}
						/>
						<RevealWidget isOpen={!!tunnelError}>
							<NoticeWidget>{tunnelError}</NoticeWidget>
						</RevealWidget>
						<div className={settingsStyles.form__actions}>
							<ButtonWidget
								variant="primary"
								borderRadius="12px"
								type="submit"
								text={t("settings.tunnel.connect")}
								isLoading={isConnecting}
								isDisabled={!token.trim()}
							/>
							<ButtonWidget
								variant="secondary"
								borderRadius="12px"
								text={t("settings.tunnel.guide.open")}
								onClick={() => setIsGuideOpen(true)}
							/>
						</div>
					</form>
				)}
			</CardWidget>
			<PopupWidget
				isOpen={isGuideOpen}
				title={t("settings.tunnel.guide.title")}
				subtitle={t("settings.tunnel.guide.subtitle")}
				closeLabel={t("settings.close")}
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							icon={ExternalIcon}
							text={t("settings.tunnel.guide.cloudflare")}
							onClick={() => void settingsApi.openHelp("cloudflare-tokens").catch(() => undefined)}
						/>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							text={t("settings.tunnel.guide.done")}
							onClick={() => setIsGuideOpen(false)}
						/>
					</>
				)}
				onClose={() => setIsGuideOpen(false)}
			>
				<ol className={settingsStyles.guide}>
					{GUIDE_STEPS.map(step => (
						<li
							key={step}
							className={settingsStyles.guide__step}
						>
							<StyledTextWidget
								size="s14"
								weight="w600"
							>
								{t(`settings.tunnel.guide.steps.${step}.title`)}
							</StyledTextWidget>
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={settingsStyles.text}
							>
								{t(`settings.tunnel.guide.steps.${step}.text`)}
							</StyledTextWidget>
						</li>
					))}
				</ol>
				<NoticeWidget>{t("settings.tunnel.guide.warning")}</NoticeWidget>
			</PopupWidget>
		</>
	);
}

Server.displayName = "Settings.Server";

const Ai: React.FC = () => {
	const { t } = useTranslation();
	const [connection, setConnection] = useState<AiConnection | null | undefined>(undefined);
	const [kind, setKind] = useState<AiConnectionKind>("subscription");
	const [key, setKey] = useState("");
	const [isConnecting, setIsConnecting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		void aiApi.connection().then(setConnection).catch(() => setConnection(null));
	}, []);

	const connect = async () => {
		setIsConnecting(true);
		setError(null);
		try {
			setConnection(await aiApi.connect(kind, key));
			setKey("");
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsConnecting(false);
		}
	}

	return (
		<CardWidget
			title={t("settings.ai.title")}
			action={connection !== undefined && (
				<TagWidget
					tone={connection ? "success" : "neutral"}
					hasDot
				>
					{t(connection ? "settings.ai.connected" : "settings.ai.off")}
				</TagWidget>
			)}
		>
			{connection === undefined && (
				<LoaderSpinnerWidget
					size={20}
					borderWidth={2}
				/>
			)}
			{connection && (
				<Row
					title={t(`editor.ai.connected.${connection.kind}`, { label: connection.label })}
					text={t("editor.ai.scope")}
				>
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						text={t("editor.ai.disconnect")}
						onClick={() => {
							setConnection(null);
							void aiApi.disconnect().catch(() => undefined);
						}}
					/>
				</Row>
			)}
			{connection === null && (
				<form
					className={settingsStyles.form}
					onSubmit={event => {
						event.preventDefault();
						void connect();
					}}
				>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={settingsStyles.text}
					>
						{t("editor.ai.scope")}
					</StyledTextWidget>
					<span className={settingsStyles.inline}>
						<SegmentedControlWidget
							label={t("editor.ai.connect.kind")}
							options={[{ value: "subscription", label: t("editor.ai.connect.subscription") }, { value: "api-key", label: t("editor.ai.connect.api-key") }]}
							value={kind}
							onChange={value => {
								setError(null);
								setKind(value);
							}}
						/>
					</span>
					{kind === "api-key" ? (
						<SecretFieldWidget
							name="ai-key"
							placeholder={t("editor.ai.connect.key")}
							value={key}
							onChange={event => {
								setError(null);
								setKey(event.target.value);
							}}
						/>
					) : (
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={settingsStyles.text}
						>
							{t("editor.ai.connect.subscription-hint")}
						</StyledTextWidget>
					)}
					<RevealWidget isOpen={!!error}>
						<NoticeWidget>{error}</NoticeWidget>
					</RevealWidget>
					<div className={settingsStyles.form__actions}>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							type="submit"
							text={t(kind === "subscription" ? "editor.ai.connect.sign-in" : "editor.ai.connect.submit")}
							isLoading={isConnecting}
							isDisabled={kind === "api-key" && !key.trim()}
						/>
					</div>
				</form>
			)}
		</CardWidget>
	);
}

Ai.displayName = "Settings.Ai";

const Notifications: React.FC<{ notifications: SettingsData["notifications"]; onChange: (key: NotificationKey, isEnabled: boolean) => void }> = ({ notifications, onChange }) => {
	const { t } = useTranslation();
	const [onDevice, setOnDevice] = useState<DeviceNotifications | null>(null);

	useEffect(() => {
		void appApi.deviceNotifications().then(value => setOnDevice(value ?? { isEnabled: true, isAllowed: true })).catch(() => setOnDevice({ isEnabled: true, isAllowed: true }));
	}, []);

	const changeOnDevice = (isEnabled: boolean) => {
		const previous = onDevice;
		setOnDevice(current => ({ isAllowed: current?.isAllowed ?? true, isEnabled }));
		void appApi.setDeviceNotifications(isEnabled)
			.then(value => setOnDevice(value ?? { isEnabled, isAllowed: true }))
			.catch(() => setOnDevice(previous));
	}

	return (
		<CardWidget title={t("settings.notifications.title")}>
			<div className={settingsStyles.rows}>
				<Row
					title={t("settings.notifications.device.title")}
					text={t("settings.notifications.device.text")}
				>
					<ToggleSwitchWidget
						label={t("settings.notifications.device.title")}
						isChecked={onDevice?.isEnabled ?? true}
						isDisabled={onDevice === null}
						onChange={changeOnDevice}
					/>
				</Row>
				<RevealWidget isOpen={onDevice?.isAllowed === false}>
					<NoticeWidget tone="warning">{t("settings.notifications.device.denied")}</NoticeWidget>
				</RevealWidget>
				{NOTIFICATIONS.map(key => (
					<Row
						key={key}
						title={t(`settings.notifications.items.${key}.title`)}
						text={t(`settings.notifications.items.${key}.text`)}
					>
						<ToggleSwitchWidget
							label={t(`settings.notifications.items.${key}.title`)}
							isChecked={notifications[key]}
							onChange={isEnabled => onChange(key, isEnabled)}
						/>
					</Row>
				))}
			</div>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={settingsStyles.note}
			>
				{t("settings.notifications.note")}
			</StyledTextWidget>
		</CardWidget>
	);
}

Notifications.displayName = "Settings.Notifications";

const App: React.FC = () => {
	const { t, i18n } = useTranslation();
	const { theme, setTheme } = useTheme();

	return (
		<CardWidget title={t("settings.app.title")}>
			<div className={settingsStyles.rows}>
				<Row
					title={t("settings.app.theme")}
					text={t("settings.app.theme-text")}
				>
					<SegmentedControlWidget<Theme>
						label={t("settings.app.theme")}
						size="small"
						options={(["system", "light", "dark"] as const).map(value => ({ value, label: t(`header.menu.themes.${value}`) }))}
						value={theme}
						onChange={setTheme}
					/>
				</Row>
				<Row
					title={t("settings.app.language")}
					text={t("settings.app.language-text")}
				>
					<SegmentedControlWidget<Language>
						label={t("settings.app.language")}
						size="small"
						options={[{ value: "en", label: "English" }, { value: "ru", label: "Русский" }]}
						value={i18n.language === "ru" ? "ru" : "en"}
						onChange={setLanguage}
					/>
				</Row>
			</div>
		</CardWidget>
	);
}

App.displayName = "Settings.App";

const Skeleton: React.FC = () => (
	<div className={settingsStyles.settings__grid}>
		<CardWidget>
			<SkeletonRowsWidget
				rows={6}
				lines={1}
				gap={22}
			/>
		</CardWidget>
		<div className={settingsStyles.settings__content}>
			<CardWidget>
				<SkeletonHeadingWidget width={90} />
				{[0, 1, 2, 3].map(index => (
					<SkeletonWidget
						key={index}
						width={420}
						height={46}
						rounded="12px"
					/>
				))}
			</CardWidget>
			<CardWidget>
				<SkeletonHeadingWidget width={160} />
				<SkeletonRowsWidget
					rows={1}
					side={130}
				/>
			</CardWidget>
		</div>
	</div>
);

Skeleton.displayName = "Settings.Skeleton";

export const Settings = { Sections, Row, Security, Sessions, Server, Ai, Notifications, App, Skeleton }