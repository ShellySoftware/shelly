import React, { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import devicesStyles from "./devices.module.scss";
import { useCachedState } from "@/hooks/cached-state.use";
import { useRealtimeEvent } from "@/hooks/realtime/realtime-event.use";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { useRevealOnce } from "@/hooks/reveal.use";
import { devicesApi } from "@/api/devices.api";
import { Device, FoundDevice } from "@/interfaces/devices.interface";
import { DeviceCheck, Devices } from "@/routes/devices/devices.parts";
import { ButtonWidget, InputFloatingWidget, NoticeWidget, PopupWidget, RevealWidget, SkeletonRevealWidget, StyledTextWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { pickLocalized } from "@/utils/format.util";

export const DevicesRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const [devices, setDevices] = useCachedState<Device[]>("devices");
	const [found, setFound] = useState<FoundDevice[] | null>(null);
	const [isScanning, setIsScanning] = useState(false);
	const [scanError, setScanError] = useState<string | null>(null);
	const [checks, setChecks] = useState<Record<string, DeviceCheck>>({});
	const [checking, setChecking] = useState<string | null>(null);
	const [adding, setAdding] = useState<FoundDevice | null>(null);
	const [name, setName] = useState("");
	const [addError, setAddError] = useState<string | null>(null);
	const [isAdding, setIsAdding] = useState(false);
	const [forgetting, setForgetting] = useState<Device | null>(null);
	const [remote, setRemote] = useState<Device | null>(null);
	const [isForgetting, setIsForgetting] = useState(false);
	const nameRef = useRef<HTMLInputElement>(null);
	const load = useCallback(async () => {
		setDevices(await devicesApi.list());
	}, []);
	const { status } = useRealtimeNode("devices", load);
	const isRevealed = useRevealOnce("section", "devices", !!devices);
	const entered = name.trim().toLowerCase();
	const nameProblem = !entered ? null : !/^[a-z][a-z0-9-]{0,31}$/.test(entered) ? "invalid" : devices?.some(device => device.name === entered) ? "taken" : null;

	useRealtimeEvent("devices:updated", () => void load().catch(() => undefined));

	useEffect(() => {
		if (adding) nameRef.current?.focus();
	}, [adding]);

	const scan = async () => {
		setIsScanning(true);
		setScanError(null);
		try {
			setFound(await devicesApi.scan());
		} catch (caught) {
			setScanError(errorMessage(caught));
		} finally {
			setIsScanning(false);
		}
	}

	const check = async (device: Device) => {
		setChecking(device.name);
		try {
			const playback = await devicesApi.check(device.name);
			setChecks(current => ({ ...current, [device.name]: { playback, error: null } }));
		} catch (caught) {
			setChecks(current => ({ ...current, [device.name]: { playback: null, error: errorMessage(caught) } }));
		} finally {
			setChecking(null);
		}
	}

	const add = async () => {
		if (!adding || !entered || nameProblem || isAdding) return;
		setIsAdding(true);
		setAddError(null);
		try {
			const device = await devicesApi.add(adding.key, entered);
			setDevices(current => current && [...current.filter(item => item.name !== device.name), device]);
			setFound(current => current && current.map(item => (item.key === adding.key ? { ...item, addedAs: device.name } : item)));
			setAdding(null);
		} catch (caught) {
			setAddError(errorMessage(caught));
		} finally {
			setIsAdding(false);
		}
	}

	const forget = async (device: Device) => {
		setIsForgetting(true);
		try {
			await devicesApi.remove(device.name);
			setDevices(current => current && current.filter(item => item.name !== device.name));
			setFound(current => current && current.map(item => (item.addedAs === device.name ? { ...item, addedAs: null } : item)));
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
			<RevealWidget isOpen={status === "error" && !devices}>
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
			</RevealWidget>
			{(devices || status !== "error") && (
				<div className={devicesStyles.devices__grid}>
					<SkeletonRevealWidget
						ready={isRevealed && !!devices}
						skeleton={<Devices.Skeleton />}
					>
						{devices && (
							<Devices.List
								devices={devices}
								checks={checks}
								checking={checking}
								onCheck={device => void check(device)}
								onRemote={setRemote}
								onForget={setForgetting}
							/>
						)}
					</SkeletonRevealWidget>
					<div className={devicesStyles.devices__side}>
						<Devices.Found
							found={found}
							isScanning={isScanning}
							onScan={() => void scan()}
							onAdd={device => {
								setAddError(null);
								setName(device.kind === "tv" && !devices?.some(item => item.name === "tv") ? "tv" : "");
								setAdding(device);
							}}
						/>
						<RevealWidget isOpen={!!scanError}>
							<NoticeWidget>{scanError}</NoticeWidget>
						</RevealWidget>
						<Devices.Usage />
					</div>
				</div>
			)}
			<PopupWidget
				isOpen={!!adding}
				title={t("devices.add.title")}
				subtitle={adding ? [adding.title, adding.model].filter(Boolean).join(" · ") : undefined}
				closeLabel={t("devices.close")}
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("devices.cancel")}
							onClick={() => setAdding(null)}
						/>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							type="submit"
							form="device-add-form"
							text={t("devices.add.submit")}
							isLoading={isAdding}
							isDisabled={!entered || !!nameProblem}
						/>
					</>
				)}
				onClose={() => setAdding(null)}
			>
				{adding && (
					<form
						id="device-add-form"
						className={devicesStyles.popup__form}
						onSubmit={event => {
							event.preventDefault();
							void add();
						}}
					>
						<div className={devicesStyles.popup__field}>
							<InputFloatingWidget
								ref={nameRef}
								type="text"
								name="name"
								placeholder={t("devices.add.name")}
								value={name}
								isError={!!nameProblem}
								errorMessage={nameProblem ? t(`devices.add.errors.${nameProblem}`) : undefined}
								onChange={event => {
									setAddError(null);
									setName(event.target.value);
								}}
							/>
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={devicesStyles.text}
							>
								{t("devices.add.hint", { name: entered && !nameProblem ? entered : "tv" })}
							</StyledTextWidget>
						</div>
						<RevealWidget isOpen={!!addError}>
							<NoticeWidget>{addError}</NoticeWidget>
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
							{t("devices.forget.text", { title: forgetting.title })}
						</StyledTextWidget>
						{forgetting.projects.length > 0 && (
							<NoticeWidget tone="warning">
								{t("devices.forget.used", { projects: forgetting.projects.map(project => pickLocalized(project, i18n.language)).join(", ") })}
							</NoticeWidget>
						)}
					</div>
				)}
			</PopupWidget>
			<Devices.Remote
				device={remote}
				onClose={() => setRemote(null)}
			/>
		</main>
	);
}