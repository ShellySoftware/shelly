import { getVersion } from "@tauri-apps/api/app";
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import updatesStyles from "./updates.module.scss";
import { isAvailable } from "@/api/tauri.api";
import { updatesApi } from "@/api/updates.api";
import { useRealtimeEvent } from "@/hooks/realtime/realtime-event.use";
import { AppUpdate, AppUpdateProgress, AppUpdates, CoreUpdates } from "@/interfaces/updates.interface";
import { AuthLayout } from "@/layout/auth.layout";
import { ButtonWidget, CrossfadeWidget, LinearProgressWidget, NoticeWidget, PopupWidget, RevealWidget, StyledTextWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { formatBytes, pickLocalized } from "@/utils/format.util";
import { isNewer } from "@/utils/version.util";

const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
const INSTALL_POLL_MS = 4000;
const DISMISSED_KEY = "shelly.dismissed-update";

const readDismissed = (): string | null => {
	try {
		return localStorage.getItem(DISMISSED_KEY);
	} catch {
		return null;
	}
}

const writeDismissed = (version: string) => {
	try {
		localStorage.setItem(DISMISSED_KEY, version);
	} catch {
		return;
	}
}

export const useAppVersion = (): string | null => {
	const [version, setVersion] = useState<string | null>(null);

	useEffect(() => {
		void (isAvailable() ? getVersion() : Promise.resolve("0.0.1")).then(setVersion).catch(() => undefined);
	}, []);

	return version;
}

const Notes: React.FC<{ update: { notes: AppUpdate["notes"] } }> = ({ update }) => {
	const { i18n } = useTranslation();

	return (
		<ul className={updatesStyles.notes}>
			{update.notes.map((note, index) => (
				<li key={index}>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={updatesStyles.text}
					>
						{pickLocalized(note, i18n.language)}
					</StyledTextWidget>
				</li>
			))}
		</ul>
	);
}

Notes.displayName = "Updates.Notes";

export const useAppInstall = () => {
	const [progress, setProgress] = useState<AppUpdateProgress | null>(null);
	const [isInstalling, setIsInstalling] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => (isInstalling ? updatesApi.onAppProgress(setProgress) : undefined), [isInstalling]);

	const install = async (version: string) => {
		setIsInstalling(true);
		setError(null);
		setProgress(null);
		try {
			await updatesApi.installApp(version);
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsInstalling(false);
		}
	}

	return { progress, isInstalling, error, install };
}

export const UpdateScreen: React.FC<{ update: AppUpdate; onSkip: () => void }> = ({ update, onSkip }) => {
	const { t, i18n } = useTranslation();
	const { progress, isInstalling, error, install } = useAppInstall();

	useEffect(() => {
		void install(update.version);
	}, [update.version]);

	const percent = progress?.total ? (progress.downloaded / progress.total) * 100 : 0;

	return (
		<AuthLayout
			screen="update"
			title={t("updates.screen.title", { version: update.version })}
			subtitle={t("updates.screen.subtitle")}
		>
			<div className={updatesStyles.screen}>
				<Notes update={update} />
				<RevealWidget isOpen={isInstalling || !error}>
					<div className={updatesStyles.progress}>
						<LinearProgressWidget
							value={percent}
							label={t("updates.screen.progress")}
							isCaptionHidden
						/>
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={updatesStyles.text}
						>
							{progress?.total
								? t("updates.screen.downloaded", { done: formatBytes(progress.downloaded, i18n.language), total: formatBytes(progress.total, i18n.language) })
								: t("updates.screen.preparing")}
						</StyledTextWidget>
					</div>
				</RevealWidget>
				<RevealWidget isOpen={!!error && !isInstalling}>
					<div className={updatesStyles.screen}>
						<NoticeWidget>{error}</NoticeWidget>
						<div className={updatesStyles.stack}>
							<ButtonWidget
								variant="primary"
								borderRadius="12px"
								text={t("updates.retry")}
								onClick={() => void install(update.version)}
							/>
							<ButtonWidget
								variant="secondary"
								borderRadius="12px"
								text={t("updates.screen.skip")}
								onClick={onSkip}
							/>
						</div>
					</div>
				</RevealWidget>
			</div>
		</AuthLayout>
	);
}

export const CoreUpdatePopup: React.FC<{ status: CoreUpdates | null; isOpen: boolean; onClose: () => void; onStarted: (status: CoreUpdates) => void }> = ({ status, isOpen, onClose, onStarted }) => {
	const { t } = useTranslation();
	const [isStarting, setIsStarting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (isOpen) setError(null);
	}, [isOpen]);

	const start = async () => {
		setIsStarting(true);
		setError(null);
		try {
			onStarted(await updatesApi.installCore());
			onClose();
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsStarting(false);
		}
	}

	return (
		<PopupWidget
			isOpen={isOpen}
			title={t("updates.core.title", { version: status?.available?.version ?? "" })}
			subtitle={t("updates.core.subtitle", { current: status?.current ?? "" })}
			closeLabel={t("updates.close")}
			footer={(
				<>
					<ButtonWidget
						variant="secondary"
						borderRadius="12px"
						text={t("updates.cancel")}
						onClick={onClose}
					/>
					<ButtonWidget
						variant="primary"
						borderRadius="12px"
						text={t("updates.core.start")}
						isLoading={isStarting}
						onClick={() => void start()}
					/>
				</>
			)}
			onClose={onClose}
		>
			<div className={updatesStyles.screen}>
				{status?.available && <Notes update={status.available} />}
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={updatesStyles.text}
				>
					{t("updates.core.restart")}
				</StyledTextWidget>
				<RevealWidget isOpen={!!error}>
					<NoticeWidget>{error}</NoticeWidget>
				</RevealWidget>
			</div>
		</PopupWidget>
	);
}

type Banner =
	| { kind: "core-installing"; version: string }
	| { kind: "app-critical" | "app-required" | "app-available"; version: string }
	| { kind: "core-required" | "core-critical"; version: string };

const bannerOf = (app: AppUpdates | null, core: CoreUpdates | null, serverVersion: string | null, dismissed: string | null): Banner | null => {
	if (core && (core.state === "downloading" || core.state === "installing") && core.available) return { kind: "core-installing", version: core.available.version };
	if (app?.available?.isCritical) return { kind: "app-critical", version: app.available.version };
	if (app && isNewer(app.serverRequiresApp, app.current)) return { kind: "app-required", version: app.available?.version ?? app.serverRequiresApp ?? "" };
	if (app && core?.available && isNewer(app.appRequiresCore, serverVersion)) return { kind: "core-required", version: core.available.version };
	if (core?.available?.isCritical) return { kind: "core-critical", version: core.available.version };
	if (app?.available && dismissed !== app.available.version) return { kind: "app-available", version: app.available.version };
	return null;
}

export const UpdatesBar: React.FC<{ serverVersion: string | null }> = ({ serverVersion }) => {
	const { t } = useTranslation();
	const [app, setApp] = useState<AppUpdates | null>(null);
	const [core, setCore] = useState<CoreUpdates | null>(null);
	const [dismissed, setDismissed] = useState(readDismissed);
	const [isConfirming, setIsConfirming] = useState(false);
	const { isInstalling, error, install } = useAppInstall();
	const loadCore = useCallback(() => void updatesApi.core().then(setCore).catch(() => undefined), []);
	const banner = bannerOf(app, core, serverVersion, dismissed);

	useEffect(() => {
		const load = () => void updatesApi.app(serverVersion).then(setApp).catch(() => undefined);
		load();
		const timer = setInterval(load, CHECK_EVERY_MS);
		return () => clearInterval(timer);
	}, [serverVersion]);

	useEffect(() => {
		loadCore();
	}, [serverVersion, loadCore]);

	useEffect(() => {
		if (banner?.kind !== "core-installing") return;
		const timer = setInterval(loadCore, INSTALL_POLL_MS);
		return () => clearInterval(timer);
	}, [banner?.kind, loadCore]);

	useRealtimeEvent("updates:updated", loadCore);

	const action = (() => {
		if (!banner) return null;
		if (banner.kind === "core-installing") return null;
		if (banner.kind === "core-required" || banner.kind === "core-critical") {
			return core?.canInstall ? (
				<ButtonWidget
					variant="secondary"
					size="small"
					borderRadius="12px"
					text={t("updates.core.update")}
					onClick={() => setIsConfirming(true)}
				/>
			) : null;
		}
		return (
			<span className={updatesStyles.actions}>
				<ButtonWidget
					variant="secondary"
					size="small"
					borderRadius="12px"
					text={t("updates.app.update")}
					isLoading={isInstalling}
					onClick={() => app?.available && void install(app.available.version)}
				/>
				{banner.kind === "app-available" && (
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						text={t("updates.later")}
						isDisabled={isInstalling}
						onClick={() => {
							writeDismissed(banner.version);
							setDismissed(banner.version);
						}}
					/>
				)}
			</span>
		);
	})();

	return (
		<>
			<RevealWidget isOpen={!!banner}>
				<div className={updatesStyles.bar}>
					<CrossfadeWidget swapKey={banner?.kind ?? "none"}>
						<NoticeWidget
							tone={banner?.kind === "app-available" || banner?.kind === "core-installing" ? "neutral" : "warning"}
							action={action}
						>
							{banner ? t(`updates.banners.${banner.kind}`, { version: banner.version, server: serverVersion ?? "" }) : null}
							{error && <span className={updatesStyles.error}> · {error}</span>}
						</NoticeWidget>
					</CrossfadeWidget>
				</div>
			</RevealWidget>
			<CoreUpdatePopup
				status={core}
				isOpen={isConfirming}
				onClose={() => setIsConfirming(false)}
				onStarted={setCore}
			/>
		</>
	);
}