import clsx from "clsx";
import React from "react";
import { useTranslation } from "react-i18next";
import { VolumeUpIcon } from "@/assets/icons/iconly/bold";
import { BluetoothIcon } from "@/assets/icons/custom";
import devicesStyles from "./devices.module.scss";
import { BluetoothAdapter, BluetoothDevice, DeviceKind, DeviceState, FoundDevice } from "@/interfaces/devices.interface";
import { ButtonWidget, CardWidget, SkeletonHeadingWidget, SkeletonRowsWidget, StyledTextWidget, TagWidget, ToggleSwitchWidget, TooltipWidget } from "@/widget";
import { formatRelative, pickLocalized } from "@/utils/format.util";

const STATE_TONES: Record<DeviceState, "success" | "warning" | "neutral"> = { connected: "success", nearby: "warning", away: "neutral" }

const signalLevel = (signal: number): "strong" | "medium" | "weak" => (signal >= -60 ? "strong" : signal >= -75 ? "medium" : "weak");

const Icon: React.FC<{ kind: DeviceKind }> = ({ kind }) => (
	<span
		aria-hidden
		className={devicesStyles.device__icon}
	>
		{kind === "audio" ? <VolumeUpIcon size={20} /> : <BluetoothIcon size={20} />}
	</span>
);

Icon.displayName = "Devices.Icon";

const Paired: React.FC<{
	devices: BluetoothDevice[];
	isPowered: boolean;
	busy: string | null;
	onConnect: (device: BluetoothDevice, isConnected: boolean) => void;
	onForget: (device: BluetoothDevice) => void;
}> = ({ devices, isPowered, busy, onConnect, onForget }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;

	return (
		<CardWidget title={t("devices.paired.title")}>
			{devices.length === 0 && (
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={devicesStyles.text}
				>
					{t("devices.paired.empty")}
				</StyledTextWidget>
			)}
			<div className={devicesStyles.devices}>
				{devices.map(device => {
					const state = isPowered ? device.state : "away";
					const isConnected = state === "connected";
					const connect = (
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t(isConnected ? "devices.paired.disconnect" : "devices.paired.connect")}
							isLoading={busy === device.address}
							isDisabled={state === "away" || (busy !== null && busy !== device.address)}
							onClick={() => onConnect(device, !isConnected)}
						/>
					);
					return (
						<div
							key={device.address}
							className={devicesStyles.device}
						>
							<Icon kind={device.kind} />
							<span className={devicesStyles.device__body}>
								<span className={devicesStyles.device__title}>
									<span className={devicesStyles.device__name}>{device.name}</span>
									<TagWidget
										tone={STATE_TONES[state]}
										hasDot
									>
										{t(`devices.states.${state}`)}
									</TagWidget>
								</span>
								<StyledTextWidget
									size="s12"
									weight="w400"
									className={devicesStyles.text}
								>
									{[
										device.model,
										t(`devices.kinds.${device.kind}`),
										device.batteryPercent === null ? null : t("devices.battery", { percent: device.batteryPercent }),
										isPowered && device.signal !== null && state !== "away" ? t(`devices.signal.${signalLevel(device.signal)}`) : null,
										state === "away" ? t("devices.seen", { time: formatRelative(device.lastSeenAt, language) }) : null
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
							</span>
							<span className={devicesStyles.device__actions}>
								{state === "away" ? <TooltipWidget text={t(isPowered ? "devices.paired.away-hint" : "devices.adapter.off-hint")}>{connect}</TooltipWidget> : connect}
								<ButtonWidget
									variant="secondary"
									size="small"
									borderRadius="12px"
									text={t("devices.paired.forget")}
									isDisabled={busy !== null}
									onClick={() => onForget(device)}
								/>
							</span>
						</div>
					);
				})}
			</div>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={devicesStyles.note}
			>
				{t("devices.paired.note")}
			</StyledTextWidget>
		</CardWidget>
	);
}

Paired.displayName = "Devices.Paired";

const Adapter: React.FC<{ adapter: BluetoothAdapter | null; isBusy: boolean; onPower: (isPowered: boolean) => void }> = ({ adapter, isBusy, onPower }) => {
	const { t } = useTranslation();

	return (
		<CardWidget
			title={t("devices.adapter.title")}
			action={adapter && (
				<ToggleSwitchWidget
					label={t("devices.adapter.power")}
					isChecked={adapter.isPowered}
					isDisabled={isBusy}
					onChange={onPower}
				/>
			)}
		>
			{adapter ? (
				<div className={devicesStyles.rows}>
					{[
						[t("devices.adapter.state"), t(adapter.isPowered ? "devices.adapter.on" : "devices.adapter.off")],
						[t("devices.adapter.model"), adapter.model],
						[t("devices.adapter.name"), adapter.name],
						[t("devices.adapter.address"), adapter.address]
					].map(([label, value]) => (
						<div
							key={label}
							className={devicesStyles.row}
						>
							<StyledTextWidget
								size="s14"
								weight="w400"
								className={devicesStyles.text}
							>
								{label}
							</StyledTextWidget>
							<StyledTextWidget
								size="s14"
								weight="w500"
							>
								{value}
							</StyledTextWidget>
						</div>
					))}
				</div>
			) : (
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={devicesStyles.text}
				>
					{t("devices.adapter.missing")}
				</StyledTextWidget>
			)}
		</CardWidget>
	);
}

Adapter.displayName = "Devices.Adapter";

const Found: React.FC<{
	found: FoundDevice[] | null;
	isScanning: boolean;
	isPowered: boolean;
	onScan: () => void;
	onPair: (device: FoundDevice) => void;
}> = ({ found, isScanning, isPowered, onScan, onPair }) => {
	const { t } = useTranslation();
	const scan = (
		<ButtonWidget
			variant="primary"
			size="small"
			borderRadius="12px"
			text={t("devices.found.scan")}
			isLoading={isScanning}
			isDisabled={!isPowered}
			onClick={onScan}
		/>
	);

	return (
		<CardWidget
			title={t("devices.found.title")}
			action={isPowered ? scan : <TooltipWidget text={t("devices.adapter.off-hint")}>{scan}</TooltipWidget>}
		>
			{(found === null || found.length === 0) && (
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={devicesStyles.text}
				>
					{t(isScanning ? "devices.found.scanning" : found === null ? "devices.found.hint" : "devices.found.empty")}
				</StyledTextWidget>
			)}
			{found && found.length > 0 && (
				<div className={devicesStyles.devices}>
					{found.map(device => (
						<div
							key={device.address}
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
									{device.model || t("devices.found.unknown")}
								</StyledTextWidget>
								<StyledTextWidget
									size="s12"
									weight="w400"
									className={devicesStyles.text}
								>
									{[device.address, t(`devices.signal.${signalLevel(device.signal)}`)].join(" · ")}
								</StyledTextWidget>
							</span>
							<ButtonWidget
								variant="secondary"
								size="small"
								borderRadius="12px"
								text={t("devices.found.pair")}
								onClick={() => onPair(device)}
							/>
						</div>
					))}
				</div>
			)}
		</CardWidget>
	);
}

Found.displayName = "Devices.Found";

const Skeleton: React.FC = () => (
	<div className={devicesStyles.devices__grid}>
		<CardWidget>
			<SkeletonHeadingWidget width={220} />
			<SkeletonRowsWidget
				rows={3}
				icon={48}
				side={190}
				isBordered
			/>
		</CardWidget>
		<div className={devicesStyles.devices__side}>
			<CardWidget>
				<SkeletonHeadingWidget
					width={90}
					action={44}
				/>
				<SkeletonRowsWidget
					rows={4}
					lines={1}
					side={110}
					gap={12}
				/>
			</CardWidget>
			<CardWidget>
				<SkeletonHeadingWidget
					width={70}
					action={84}
				/>
				<SkeletonRowsWidget
					rows={1}
					lines={2}
				/>
			</CardWidget>
		</div>
	</div>
);

Skeleton.displayName = "Devices.Skeleton";

export const Devices = { Icon, Paired, Adapter, Found, Skeleton }