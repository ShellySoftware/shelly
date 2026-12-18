import React, { useEffect, useState } from "react";
import { useCachedState } from "@/hooks/cached-state.use";
import { useTranslation } from "react-i18next";
import settingsStyles from "./settings.module.scss";
import { gpuApi } from "@/api/gpu.api";
import { toApiError } from "@/api/http.api";
import { LlmCheck, LlmInstall, LlmModel, LlmState } from "@/interfaces/gpu.interface";
import { Settings, SkeletonRows } from "@/routes/settings/settings.parts";
import { ButtonWidget, CardWidget, CrossfadeWidget, InputFloatingWidget, LinearProgressWidget, LoaderSpinnerWidget, RevealWidget, SkeletonRevealWidget, StyledTextWidget, SwapWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { formatMemory, formatPercent } from "@/utils/format.util";

const BUSY_REFRESH_MS = 2000;
const IDLE_REFRESH_MS = 15_000;
const CONFIRM_MS = 4000;

const Model: React.FC<{ model: LlmModel; onDefault: () => void; onRemove: () => void }> = ({ model, onDefault, onRemove }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
	const [isConfirming, setIsConfirming] = useState(false);
	const [isRemoving, setIsRemoving] = useState(false);

	useEffect(() => {
		if (!isConfirming) return;
		const timer = setTimeout(() => setIsConfirming(false), CONFIRM_MS);
		return () => clearTimeout(timer);
	}, [isConfirming]);

	const facts = [
		model.parameters,
		model.quantization,
		formatMemory(model.sizeBytes, language),
		model.tokensPerSecond === null ? null : t("settings.llm.speed", { speed: new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(model.tokensPerSecond) }),
		model.isDefault ? t("settings.llm.default") : null
	].filter(Boolean).join(" · ");

	return (
		<Settings.Row
			title={model.name}
			text={facts}
		>
			{!model.isDefault && (
				<ButtonWidget
					variant="secondary"
					size="small"
					borderRadius="12px"
					text={t("settings.llm.make-default")}
					onClick={onDefault}
				/>
			)}
			<ButtonWidget
				variant={isConfirming ? "danger" : "secondary"}
				size="small"
				borderRadius="12px"
				text={t(isConfirming ? "settings.llm.remove-confirm" : "settings.llm.remove")}
				isLoading={isRemoving}
				isDisabled={isRemoving}
				onClick={() => {
					if (!isConfirming) return setIsConfirming(true);
					setIsRemoving(true);
					onRemove();
				}}
			/>
		</Settings.Row>
	);
}

Model.displayName = "Settings.LlmModel";

const Install: React.FC<{ install: LlmInstall; onClose: () => void }> = ({ install, onClose }) => {
	const { t, i18n } = useTranslation();
	const text = install.state === "downloading" && install.progress !== null
		? t("settings.llm.installing.downloading", { percent: formatPercent(install.progress, i18n.language) })
		: install.state === "failed"
			? t("settings.llm.installing.failed", { reason: install.error ?? "" })
			: t(`settings.llm.installing.${install.state}`);

	return (
		<Settings.Row
			title={install.name}
			text={(
				<>
					<span className={install.state === "failed" ? settingsStyles.gpu__issue : settingsStyles.gpu__status}>
						<SwapWidget swapKey={install.state}>{text}</SwapWidget>
					</span>
					<RevealWidget isOpen={install.state === "downloading" && install.progress !== null}>
						<span className={settingsStyles.llm__progress}>
							<LinearProgressWidget value={(install.progress ?? 1) * 100} />
						</span>
					</RevealWidget>
				</>
			)}
		>
			{install.state === "failed" ? (
				<ButtonWidget
					variant="secondary"
					size="small"
					borderRadius="12px"
					text={t("settings.llm.installing.close")}
					onClick={onClose}
				/>
			) : (
				<LoaderSpinnerWidget
					size={18}
					borderWidth={2}
				/>
			)}
		</Settings.Row>
	);
}

Install.displayName = "Settings.LlmInstall";

export const Llm: React.FC = () => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
	const [state, setState] = useCachedState<LlmState>("settings-llm");
	const [error, setError] = useState<string | null>(null);
	const [isMissing, setIsMissing] = useCachedState<boolean>("settings-llm-missing");
	const [name, setName] = useState("");
	const [check, setCheck] = useState<LlmCheck | null>(null);
	const [checkedFor, setCheckedFor] = useState("");
	const [isChecking, setIsChecking] = useState(false);
	const [isInstalling, setIsInstalling] = useState(false);
	const [hidden, setHidden] = useState<string[]>([]);
	const isBusy = !!state && (state.server === "starting" || state.installs.some(install => install.state !== "failed"));
	useEffect(() => {
		let isActive = true;
		const load = () => void gpuApi.llm().then(next => {
			if (!isActive) return;
			setState(next);
			setError(null);
		}).catch(caught => {
			if (!isActive) return;
			if (toApiError(caught).status === 404) setIsMissing(true);
			else setError(errorMessage(caught));
		});
		load();
		const timer = setInterval(load, isBusy ? BUSY_REFRESH_MS : IDLE_REFRESH_MS);
		return () => {
			isActive = false;
			clearInterval(timer);
		}
	}, [isBusy]);

	const act = async (work: () => Promise<LlmState>) => {
		try {
			setState(await work());
			setError(null);
		} catch (caught) {
			setError(errorMessage(caught));
		}
	}

	const runCheck = async () => {
		if (!name.trim()) return;
		setIsChecking(true);
		setCheck(null);
		setError(null);
		try {
			setCheck(await gpuApi.checkModel(name.trim()));
			setCheckedFor(name.trim());
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsChecking(false);
		}
	}

	const install = async () => {
		if (!check) return;
		setIsInstalling(true);
		await act(() => gpuApi.installModel(check.name));
		setHidden(current => current.filter(item => item !== check.name));
		setIsInstalling(false);
		setName("");
		setCheck(null);
	}

	const verdict = check && t(`settings.llm.verdict.${check.verdict === "ram" && check.videoBytes === 0 ? "cpu" : check.verdict}`, {
		need: formatMemory(check.needBytes, language),
		video: formatMemory(check.videoBytes, language),
		memory: formatMemory(check.memoryBytes, language),
		weights: formatMemory(check.weightsBytes, language),
		disk: formatMemory(check.diskBytes, language)
	});
	const installs = state?.installs.filter(item => !(item.state === "failed" && hidden.includes(item.name))) ?? [];

	if (isMissing) return null;

	return (
		<CardWidget title={t("settings.llm.title")}>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={settingsStyles.text}
			>
				{t("settings.llm.intro")}
			</StyledTextWidget>
			<SkeletonRevealWidget
				ready={state !== null || error !== null}
				className={settingsStyles.rows}
				skeleton={<SkeletonRows rows={2} />}
			>
				{state !== null && (
					<CrossfadeWidget swapKey={state.models.length === 0 && installs.length === 0 ? "empty" : "models"}>
						{state.models.length === 0 && installs.length === 0 && (
							<StyledTextWidget
								size="s14"
								weight="w400"
								className={settingsStyles.text}
							>
								{t("settings.llm.empty")}
							</StyledTextWidget>
						)}
						{state.models.map(model => (
							<Model
								key={model.name}
								model={model}
								onDefault={() => void act(() => gpuApi.defaultModel(model.name))}
								onRemove={() => void act(() => gpuApi.removeModel(model.name))}
							/>
						))}
						{installs.map(item => (
							<Install
								key={item.name}
								install={item}
								onClose={() => setHidden(current => [...current, item.name])}
							/>
						))}
					</CrossfadeWidget>
				)}
			</SkeletonRevealWidget>
			<RevealWidget isOpen={state !== null && (state.server === "starting" || state.server === "failed")}>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={state?.server === "failed" ? settingsStyles.gpu__issue : settingsStyles.gpu__status}
				>
					{state?.server === "failed" ? t("settings.llm.server.failed", { reason: state.error ?? "" }) : t("settings.llm.server.starting")}
				</StyledTextWidget>
			</RevealWidget>
			<form
				className={settingsStyles.llm__form}
				onSubmit={event => {
					event.preventDefault();
					void (check && checkedFor === name.trim() && check.verdict !== "no" && check.verdict !== "disk" ? install() : runCheck());
				}}
			>
				<div className={settingsStyles.llm__field}>
					<InputFloatingWidget
						type="text"
						name="model"
						placeholder={t("settings.llm.name")}
						value={name}
						onChange={event => {
							setName(event.target.value);
							setCheck(null);
						}}
					/>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={settingsStyles.text}
					>
						{t("settings.llm.hint")}
					</StyledTextWidget>
				</div>
				<ButtonWidget
					variant="secondary"
					borderRadius="12px"
					text={t("settings.llm.check")}
					isLoading={isChecking}
					isDisabled={!name.trim() || isChecking}
					onClick={() => void runCheck()}
				/>
				<ButtonWidget
					variant="primary"
					borderRadius="12px"
					text={t("settings.llm.install")}
					isLoading={isInstalling}
					isDisabled={!check || checkedFor !== name.trim() || check.verdict === "no" || check.verdict === "disk" || isInstalling}
					onClick={() => void install()}
				/>
			</form>
			<RevealWidget isOpen={!!verdict}>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={check?.verdict === "gpu" ? settingsStyles.gpu__status : settingsStyles.gpu__issue}
				>
					{verdict}
				</StyledTextWidget>
			</RevealWidget>
			{error && (
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={settingsStyles.gpu__issue}
				>
					{error}
				</StyledTextWidget>
			)}
		</CardWidget>
	);
}

Llm.displayName = "Settings.Llm";