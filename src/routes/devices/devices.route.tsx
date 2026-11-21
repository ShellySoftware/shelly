import React, { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import devicesStyles from "./devices.module.scss";
import { useCachedState } from "@/hooks/cached-state.use";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { useRevealOnce } from "@/hooks/reveal.use";
import { devicesApi } from "@/api/devices.api";
import { BluetoothDevice, Devices as DevicesData, FoundDevice } from "@/interfaces/devices.interface";
import { Devices } from "@/routes/devices/devices.parts";
import { ButtonWidget, InputFloatingWidget, NoticeWidget, PopupWidget, RevealWidget, SkeletonRevealWidget, StyledTextWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { pickLocalized } from "@/utils/format.util";

export const DevicesRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const [data, setData] = useCachedState<DevicesData>("devices");
	const [found, setFound] = useState<FoundDevice[] | null>(null);
	const [isScanning, setIsScanning] = useState(false);
	const [isSwitching, setIsSwitching] = useState(false);
	const [busy, setBusy] = useState<string | null>(null);
	const [pairing, setPairing] = useState<FoundDevice | null>(null);
	const [name, setName] = useState("");
	const [pairError, setPairError] = useState<string | null>(null);
	const [isPairing, setIsPairing] = useState(false);
	const [forgetting, setForgetting] = useState<BluetoothDevice | null>(null);
	const [isForgetting, setIsForgetting] = useState(false);
	const nameRef = useRef<HTMLInputElement>(null);
	const load = useCallback(async () => {
		setData(await devicesApi.get());
	}, []);
	const { status } = useRealtimeNode("devices", load);
	const isRevealed = useRevealOnce("section", "devices", !!data);
	const isPowered = !!data?.adapter?.isPowered;
	const entered = name.trim().toLowerCase();
	const nameProblem = !entered ? null : !/^[a-z][a-z0-9-]*$/.test(entered) ? "invalid" : data?.devices.some(device => device.name === entered) ? "taken" : null;

	useEffect(() => {
		if (pairing) nameRef.current?.focus();
	}, [pairing]);

	const setPower = async (isOn: boolean) => {
		setIsSwitching(true);
		try {
			const powered = await devicesApi.setPower(isOn);
			setData(current => current && current.adapter && { ...current, adapter: { ...current.adapter, isPowered: powered } });
			if (!powered) setFound(null);
		} finally {
			setIsSwitching(false);
		}
	}

	const scan = async () => {
		setIsScanning(true);
		try {
			const devices = await devicesApi.scan();
			setFound(devices.filter(device => !data?.devices.some(paired => paired.address === device.address)));
		} finally {
			setIsScanning(false);
		}
	}

	const pair = async () => {
		if (!pairing || !entered || nameProblem || isPairing) return;
		setIsPairing(true);
		setPairError(null);
		try {
			const device = await devicesApi.pair(pairing.address, entered);
			setData(current => current && { ...current, devices: [...current.devices, device] });
			setFound(current => current && current.filter(item => item.address !== device.address));
			setPairing(null);
		} catch (caught) {
			setPairError(errorMessage(caught));
		} finally {
			setIsPairing(false);
		}
	}

	const connect = async (device: BluetoothDevice, isConnected: boolean) => {
		setBusy(device.address);
		try {
			const connected = await devicesApi.setConnected(device.address, isConnected);
			setData(current => current && {
				...current,
				devices: current.devices.map(item => (item.address === device.address ? { ...item, state: connected ? "connected" : "nearby", lastSeenAt: Date.now() } : item))
			});
		} finally {
			setBusy(null);
		}
	}

	const forget = async (device: BluetoothDevice) => {
		setIsForgetting(true);
		try {
			await devicesApi.forget(device.address);
			setData(current => current && { ...current, devices: current.devices.filter(item => item.address !== device.address) });
			setForgetting(null);
		} finally {
			setIsForgetting(false);
		}
	}

	return (
		<main>
			<div className={devicesStyles.devices__hello}>
				<h1>{t("devices.title")}</h1>
				<p>{t("devices.subtitle")}</p>
			</div>
			{status === "error" && !data && (
				<NoticeWidget
					tone="warning"
					action={(
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t("common.retry")}
							onClick={() => void load().catch(() => undefined)}
						/>
					)}
				>
					{t("devices.failed")}
				</NoticeWidget>
			)}
			<SkeletonRevealWidget
				ready={isRevealed && !!data}
				skeleton={status === "error" ? null : <Devices.Skeleton />}
			>
				{data && (
					<div className={devicesStyles.devices__grid}>
						<Devices.Paired
							devices={data.devices}
							isPowered={isPowered}
							busy={busy}
							onConnect={(device, isConnected) => void connect(device, isConnected).catch(() => undefined)}
							onForget={setForgetting}
						/>
						<div className={devicesStyles.devices__side}>
							<Devices.Adapter
								adapter={data.adapter}
								isBusy={isSwitching}
								onPower={isOn => void setPower(isOn).catch(() => undefined)}
							/>
							<Devices.Found
								found={found}
								isScanning={isScanning}
								isPowered={isPowered}
								onScan={() => void scan().catch(() => undefined)}
								onPair={device => {
									setPairError(null);
									setName("");
									setPairing(device);
								}}
							/>
						</div>
					</div>
				)}
			</SkeletonRevealWidget>
			<PopupWidget
				isOpen={!!pairing}
				title={t("devices.pair.title")}
				subtitle={pairing ? pairing.model || pairing.address : undefined}
				closeLabel={t("devices.close")}
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("devices.cancel")}
							onClick={() => setPairing(null)}
						/>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							type="submit"
							form="device-pair-form"
							text={t("devices.pair.submit")}
							isLoading={isPairing}
							isDisabled={!entered || !!nameProblem}
						/>
					</>
				)}
				onClose={() => setPairing(null)}
			>
				{pairing && (
					<form
						id="device-pair-form"
						className={devicesStyles.popup__form}
						onSubmit={event => {
							event.preventDefault();
							void pair();
						}}
					>
						<div className={devicesStyles.popup__field}>
							<InputFloatingWidget
								ref={nameRef}
								type="text"
								name="name"
								placeholder={t("devices.pair.name")}
								value={name}
								isError={!!nameProblem}
								errorMessage={nameProblem ? t(`devices.pair.errors.${nameProblem}`) : undefined}
								onChange={event => {
									setPairError(null);
									setName(event.target.value);
								}}
							/>
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={devicesStyles.text}
							>
								{t("devices.pair.hint", { name: entered && !nameProblem ? entered : "speaker" })}
							</StyledTextWidget>
						</div>
						<RevealWidget isOpen={!!pairError}>
							<NoticeWidget>{pairError}</NoticeWidget>
						</RevealWidget>
					</form>
				)}
			</PopupWidget>
			<PopupWidget
				isOpen={!!forgetting}
				title={t("devices.forget.title")}
				subtitle={forgetting?.name}
				closeLabel={t("devices.close")}
				tone="danger"
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("devices.cancel")}
							onClick={() => setForgetting(null)}
						/>
						<ButtonWidget
							variant="danger"
							borderRadius="12px"
							text={t("devices.forget.confirm")}
							isLoading={isForgetting}
							onClick={() => forgetting && void forget(forgetting).catch(() => undefined)}
						/>
					</>
				)}
				onClose={() => setForgetting(null)}
			>
				{forgetting && (
					<div className={devicesStyles.popup__form}>
						<StyledTextWidget
							size="s14"
							weight="w400"
							className={devicesStyles.text}
						>
							{t("devices.forget.text", { model: forgetting.model })}
						</StyledTextWidget>
						{forgetting.projects.length > 0 && (
							<NoticeWidget tone="warning">
								{t("devices.forget.used", { projects: forgetting.projects.map(project => pickLocalized(project, i18n.language)).join(", ") })}
							</NoticeWidget>
						)}
					</div>
				)}
			</PopupWidget>
		</main>
	);
}