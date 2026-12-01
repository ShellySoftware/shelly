import clsx from "clsx";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import remoteStyles from "./remote.module.scss";
import { devicesApi } from "@/api/devices.api";
import { Device, DeviceOperation, Playback } from "@/interfaces/devices.interface";
import { BackIcon, ForwardIcon, PauseIcon, PlayIcon, VolumeIcon } from "@/routes/files/viewer/viewer-icons";
import { clockOf } from "@/routes/files/viewer/video.viewer";
import { NoticeWidget, PopupWidget, StyledTextWidget, TagWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { formatPercent } from "@/utils/format.util";

const POLL_MS = 2000;
const TICK_MS = 500;
const SKIP_SECONDS = 30;
const VOLUME_SETTLE_MS = 300;

export const CASTABLE = /\.(mp4|m4v|mov|mkv|webm|avi|ts|mp3|m4a|aac|flac|wav|ogg|opus|jpe?g|png|webp|gif)$/i;

const isActive = (playback: Playback | null): boolean => playback?.state === "playing" || playback?.state === "paused" || playback?.state === "buffering";

export const Remote: React.FC<{ device: Device | null; onClose: () => void }> = ({ device, onClose }) => {
	const { t, i18n } = useTranslation();
	const name = device?.name ?? null;
	const [playback, setPlayback] = useState<Playback | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState<DeviceOperation | null>(null);
	const [seeking, setSeeking] = useState<number | null>(null);
	const [volume, setVolume] = useState<number | null>(null);
	const [now, setNow] = useState(() => Date.now());
	const syncedAtRef = useRef(Date.now());
	const shownRef = useRef<Device | null>(device);
	if (device) shownRef.current = device;
	const shown = shownRef.current;

	useEffect(() => {
		if (!name) return;
		setPlayback(null);
		setError(null);
		setVolume(null);
		let isOpen = true;
		const load = () => devicesApi.control(name, "status").then(found => {
			if (!isOpen || !found) return;
			setPlayback(found);
			syncedAtRef.current = Date.now();
			setNow(Date.now());
			setError(null);
		}).catch(caught => isOpen && setError(errorMessage(caught)));
		void load();
		const timer = setInterval(() => void load(), POLL_MS);
		return () => {
			isOpen = false;
			clearInterval(timer);
		}
	}, [name]);

	useEffect(() => {
		if (playback?.state !== "playing") return;
		const timer = setInterval(() => setNow(Date.now()), TICK_MS);
		return () => clearInterval(timer);
	}, [playback?.state]);

	const send = async (operation: DeviceOperation, body?: Record<string, unknown>) => {
		if (!name) return;
		setBusy(operation);
		setError(null);
		try {
			const next = await devicesApi.control(name, operation, body);
			if (next) {
				setPlayback(next);
				syncedAtRef.current = Date.now();
				setNow(Date.now());
			}
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setBusy(null);
		}
	}

	useEffect(() => {
		if (volume === null || !name) return;
		const timer = setTimeout(() => void send("volume", { level: volume }), VOLUME_SETTLE_MS);
		return () => clearTimeout(timer);
	}, [volume]);

	const duration = playback?.duration ?? null;
	const position = playback?.position == null ? null : playback.state === "playing"
		? Math.min(duration ?? Number.POSITIVE_INFINITY, playback.position + (now - syncedAtRef.current) / 1000)
		: playback.position;
	const shownPosition = seeking ?? position ?? 0;
	const isPlaying = playback?.state === "playing" || playback?.state === "buffering";
	const canSeek = isActive(playback) && duration !== null && duration > 0;
	const commitSeek = () => {
		if (seeking === null) return;
		void send("seek", { seconds: seeking }).finally(() => setSeeking(null));
	}

	return (
		<PopupWidget
			isOpen={!!device}
			title={t("devices.remote.title")}
			subtitle={shown ? `${shown.name} · ${shown.title}` : undefined}
			closeLabel={t("devices.remote.close")}
			onClose={onClose}
		>
			<div className={remoteStyles.remote}>
				<div className={remoteStyles.remote__now}>
					<TagWidget
						tone={isPlaying ? "success" : "neutral"}
						hasDot
					>
						{playback ? t(`devices.state.${playback.state}`) : t("devices.remote.connecting")}
					</TagWidget>
					<StyledTextWidget
						size="s16"
						weight="w600"
						className={remoteStyles.remote__title}
					>
						{isActive(playback) ? playback?.title ?? t("devices.remote.untitled") : t("devices.remote.nothing")}
					</StyledTextWidget>
				</div>
				<div
					className={clsx(
						remoteStyles.remote__timeline,
						{
							[remoteStyles["remote__timeline--off"]]: !canSeek
						}
					)}
				>
					<input
						type="range"
						min={0}
						max={duration ?? 0}
						step={1}
						value={Math.min(shownPosition, duration ?? 0)}
						disabled={!canSeek}
						aria-label={t("devices.remote.position")}
						className={remoteStyles.remote__progress}
						style={{ "--played": `${duration ? (shownPosition / duration) * 100 : 0}%` } as React.CSSProperties}
						onChange={event => setSeeking(Number(event.target.value))}
						onPointerUp={commitSeek}
						onKeyUp={commitSeek}
					/>
					<span className={remoteStyles.remote__times}>
						<span>{clockOf(shownPosition)}</span>
						<span>{duration ? clockOf(duration) : "—"}</span>
					</span>
				</div>
				<div className={remoteStyles.remote__buttons}>
					<button
						type="button"
						aria-label={t("devices.remote.back", { count: SKIP_SECONDS })}
						title={t("devices.remote.back", { count: SKIP_SECONDS })}
						disabled={!canSeek || busy !== null}
						className={remoteStyles.remote__button}
						onClick={() => void send("seek", { seconds: Math.max(0, (position ?? 0) - SKIP_SECONDS) })}
					>
						<BackIcon size={22} />
					</button>
					<button
						type="button"
						aria-label={t(isPlaying ? "devices.remote.pause" : "devices.remote.play")}
						disabled={!isActive(playback) || busy !== null}
						className={clsx(
							remoteStyles.remote__button,
							remoteStyles["remote__button--main"]
						)}
						onClick={() => void send(isPlaying ? "pause" : "resume")}
					>
						{isPlaying ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
					</button>
					<button
						type="button"
						aria-label={t("devices.remote.forward", { count: SKIP_SECONDS })}
						title={t("devices.remote.forward", { count: SKIP_SECONDS })}
						disabled={!canSeek || busy !== null}
						className={remoteStyles.remote__button}
						onClick={() => void send("seek", { seconds: Math.min(duration ?? 0, (position ?? 0) + SKIP_SECONDS) })}
					>
						<ForwardIcon size={22} />
					</button>
					<button
						type="button"
						disabled={!isActive(playback) || busy !== null}
						className={remoteStyles.remote__stop}
						onClick={() => void send("stop")}
					>
						{t("devices.remote.stop")}
					</button>
				</div>
				<label className={remoteStyles.remote__volume}>
					<VolumeIcon size={18} />
					<span className={remoteStyles.remote__label}>{t("devices.remote.volume")}</span>
					<input
						type="range"
						min={0}
						max={1}
						step={0.01}
						value={volume ?? playback?.volume ?? 0}
						disabled={playback?.volume == null}
						className={remoteStyles.remote__progress}
						style={{ "--played": `${(volume ?? playback?.volume ?? 0) * 100}%` } as React.CSSProperties}
						onChange={event => setVolume(Number(event.target.value))}
					/>
					<span className={remoteStyles.remote__percent}>{formatPercent(volume ?? playback?.volume ?? 0, i18n.language)}</span>
				</label>
				{error && <NoticeWidget tone="danger">{error}</NoticeWidget>}
			</div>
		</PopupWidget>
	);
}

Remote.displayName = "Devices.Remote";