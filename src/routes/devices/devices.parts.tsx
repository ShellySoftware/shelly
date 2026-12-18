import clsx from "clsx";
import React from "react";
import { useTranslation } from "react-i18next";
import { CategoryIcon, VolumeUpIcon } from "@/assets/icons/iconly/bold";
import { MonitorIcon } from "@/assets/icons/custom";
import devicesStyles from "./devices.module.scss";
import { Remote } from "@/routes/devices/remote.part";
import { Device, DeviceKind, FoundDevice, Playback } from "@/interfaces/devices.interface";
import { ButtonWidget, CardWidget, RevealWidget, SkeletonHeadingWidget, SkeletonLineWidget, SkeletonWidget, StyledTextWidget, SwapWidget, TagWidget } from "@/widget";
import { useLeavingList } from "@/hooks/leaving-list.use";
import { formatRelative, pickLocalized } from "@/utils/format.util";

const formatTime = (total: number): string => {
	const seconds = Math.max(0, Math.floor(total));
	const hours = Math.floor(seconds / 3600);
	const minutes = String(Math.floor(seconds / 60) % 60).padStart(hours > 0 ? 2 : 1, "0");
	return `${hours > 0 ? `${hours}:` : ""}${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

const Icon: React.FC<{ kind: DeviceKind }> = ({ kind }) => (
	<span
		aria-hidden
		className={devicesStyles.device__icon}
	>
		{kind === "tv" ? <MonitorIcon size={20} /> : kind === "speaker" ? <VolumeUpIcon size={20} /> : <CategoryIcon size={20} />}
	</span>
);

Icon.displayName = "Devices.Icon";

export interface DeviceCheck {
	playback: Playback | null;
	error: string | null;
}

const PlaybackLine: React.FC<{ check: DeviceCheck }> = ({ check }) => {
	const { t } = useTranslation();
	const playback = check.playback;
	if (check.error) {
		return (
			<StyledTextWidget
				size="s12"
				weight="w500"
				className={devicesStyles.problem}
			>
				{check.error}
			</StyledTextWidget>
		);
	}
	if (!playback) return null;
	const isActive = playback.state === "playing" || playback.state === "paused" || playback.state === "buffering";
	const parts = [
		isActive && playback.title ? t(`devices.playback.${playback.state}`, { title: playback.title }) : t("devices.playback.idle"),
		isActive && playback.position !== null ? (playback.duration ? `${formatTime(playback.position)} / ${formatTime(playback.duration)}` : formatTime(playback.position)) : null,
		playback.volume !== null ? t("devices.playback.volume", { percent: Math.round(playback.volume * 100) }) : null
	];
	return (
		<StyledTextWidget
			size="s12"
			weight="w500"
		>
			{parts.filter(Boolean).join(" · ")}
		</StyledTextWidget>
	);
}

PlaybackLine.displayName = "Devices.PlaybackLine";

const List: React.FC<{
	devices: Device[];
	checks: Record<string, DeviceCheck>;
	checking: string | null;
	onCheck: (device: Device) => void;
	onRemote: (device: Device) => void;
	onForget: (device: Device) => void;
}> = ({ devices, checks, checking, onCheck, onRemote, onForget }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
	const deviceEntries = useLeavingList(devices, device => device.name);

	return (
		<CardWidget title={t("devices.list.title")}>
			<RevealWidget isOpen={devices.length === 0}>
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={devicesStyles.text}
				>
					{t("devices.list.empty")}
				</StyledTextWidget>
			</RevealWidget>
			<div className={devicesStyles.devices}>
				{deviceEntries.map(({ item: device, key, isPresent }) => (
					<RevealWidget
						key={key}
						isOpen={isPresent}
						isAppearing
					>
						<div
							className={devicesStyles.device}
						>
							<Icon kind={device.kind} />
							<span className={devicesStyles.device__body}>
								<span className={devicesStyles.device__title}>
									<span className={devicesStyles.device__name}>{device.name}</span>
									<TagWidget
										tone={device.isOnline ? "success" : "neutral"}
										hasDot
									>
										{t(device.isOnline ? "devices.states.online" : "devices.states.offline")}
									</TagWidget>
								</span>
								<StyledTextWidget
									size="s12"
									weight="w400"
									className={devicesStyles.text}
								>
									{[
										device.title,
										device.model && device.model !== device.title ? device.model : null,
										t(`devices.protocols.${device.protocol}`),
										device.host,
										!device.isOnline && device.lastSeenAt ? t("devices.seen", { time: formatRelative(device.lastSeenAt, language) }) : null
									].filter(Boolean).join(" · ")}
								</StyledTextWidget>
								<StyledTextWidget
									size="s12"
									weight="w400"
									className={devicesStyles.text}
								>
									{device.projects.length > 0
										? t("devices.used-by", { projects: device.projects.map(project => pickLocalized(project, language)).join(", ") })
										: t("devices.unused")}
								</StyledTextWidget>
								<RevealWidget isOpen={!!checks[device.name]}>
									{checks[device.name] ? <PlaybackLine check={checks[device.name]} /> : null}
								</RevealWidget>
							</span>
							<span className={devicesStyles.device__actions}>
								<ButtonWidget
									variant="secondary"
									size="small"
									borderRadius="12px"
									text={t("devices.list.remote")}
									isDisabled={!device.isOnline}
									onClick={() => onRemote(device)}
								/>
								<ButtonWidget
									variant="secondary"
									size="small"
									borderRadius="12px"
									text={t("devices.list.check")}
									isLoading={checking === device.name}
									isDisabled={checking !== null && checking !== device.name}
									onClick={() => onCheck(device)}
								/>
								<ButtonWidget
									variant="secondary"
									size="small"
									borderRadius="12px"
									text={t("devices.list.forget")}
									onClick={() => onForget(device)}
								/>
							</span>
						</div>
					</RevealWidget>
				))}
			</div>
		</CardWidget>
	);
}

List.displayName = "Devices.List";

const Found: React.FC<{
	found: FoundDevice[] | null;
	isScanning: boolean;
	onScan: () => void;
	onAdd: (device: FoundDevice) => void;
}> = ({ found, isScanning, onScan, onAdd }) => {
	const { t } = useTranslation();
	const foundEntries = useLeavingList(found ?? [], device => device.key);

	return (
		<CardWidget
			title={t("devices.found.title")}
			action={(
				<ButtonWidget
					variant="primary"
					size="small"
					borderRadius="12px"
					text={t("devices.found.scan")}
					isLoading={isScanning}
					onClick={onScan}
				/>
			)}
		>
			<RevealWidget isOpen={found === null || found.length === 0}>
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={devicesStyles.text}
				>
					<SwapWidget swapKey={isScanning ? "scanning" : found === null ? "hint" : "empty"}>
						{t(isScanning ? "devices.found.scanning" : found === null ? "devices.found.hint" : "devices.found.empty")}
					</SwapWidget>
				</StyledTextWidget>
			</RevealWidget>
			<div className={devicesStyles.devices}>
				{foundEntries.map(({ item: device, key, isPresent }) => (
					<RevealWidget
						key={key}
						isOpen={isPresent}
						isAppearing
					>
						<div
							className={clsx(
								devicesStyles.device,
								devicesStyles["device--compact"]
							)}
						>
							<Icon kind={device.kind} />
							<span className={devicesStyles.device__body}>
								<StyledTextWidget
									size="s14"
									weight="w500"
								>
									{device.title}
								</StyledTextWidget>
								<StyledTextWidget
									size="s12"
									weight="w400"
									className={devicesStyles.text}
								>
									{[device.model, t(`devices.protocols.${device.protocol}`), device.host].filter(Boolean).join(" · ")}
								</StyledTextWidget>
							</span>
							<SwapWidget swapKey={device.addedAs ? "added" : "add"}>
								{device.addedAs ? (
									<StyledTextWidget
										size="s12"
										weight="w500"
										className={devicesStyles.text}
									>
										{t("devices.found.added", { name: device.addedAs })}
									</StyledTextWidget>
								) : (
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										text={t("devices.found.add")}
										onClick={() => onAdd(device)}
									/>
								)}
							</SwapWidget>
						</div>
					</RevealWidget>
				))}
			</div>
		</CardWidget>
	);
}

Found.displayName = "Devices.Found";

const Usage: React.FC = () => {
	const { t } = useTranslation();

	return (
		<CardWidget title={t("devices.usage.title")}>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={devicesStyles.text}
			>
				{t("devices.usage.text")}
			</StyledTextWidget>
			<pre className={devicesStyles.code}>{"allow.device(\"tv\")\n\nconst tv = devices.get(\"tv\");\nawait tv.play({\n\tvolume: movies,\n\tpath: \"Dune.mp4\"\n});\nawait tv.pause();"}</pre>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={devicesStyles.text}
			>
				{t("devices.usage.support")}
			</StyledTextWidget>
		</CardWidget>
	);
}

Usage.displayName = "Devices.Usage";

const SKELETON_DEVICES = [{ name: 40, tag: 78, text: "22%", used: "34%" }, { name: 70, tag: 70, text: "40%", used: "28%" }];

const Skeleton: React.FC = () => (
	<CardWidget>
		<SkeletonHeadingWidget
			width={210}
			actionHeight={22}
		/>
		<div className={devicesStyles.devices}>
			{SKELETON_DEVICES.map((device, index) => (
				<div
					key={index}
					className={devicesStyles.device}
				>
					<SkeletonWidget
						width={48}
						height={48}
						rounded="12px"
					/>
					<span className={devicesStyles.device__body}>
						<span className={devicesStyles.device__title}>
							<SkeletonWidget
								width={device.name}
								height={12}
							/>
							<SkeletonWidget
								width={device.tag}
								height={22}
								rounded="pill"
							/>
						</span>
						<span>
							<SkeletonLineWidget
								width="94%"
								box={16}
							/>
							<SkeletonLineWidget
								width={device.text}
								box={16}
							/>
						</span>
						<SkeletonLineWidget
							width={device.used}
							box={16}
						/>
					</span>
					<span className={devicesStyles.device__actions}>
						{[76, 111, 85].map(width => (
							<SkeletonWidget
								key={width}
								width={width}
								height={36}
								rounded="12px"
							/>
						))}
					</span>
				</div>
			))}
		</div>
	</CardWidget>
);

Skeleton.displayName = "Devices.Skeleton";

export const Devices = { Icon, List, Found, Usage, Remote, Skeleton }