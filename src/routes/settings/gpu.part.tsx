import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import settingsStyles from "./settings.module.scss";
import { gpuApi } from "@/api/gpu.api";
import { IS_AI_READY } from "@/constants/features.constant";
import { GpuCard, GpuImageState, GpuJob, GpuState } from "@/interfaces/gpu.interface";
import { Llm } from "@/routes/settings/llm.part";
import { Settings, SKELETON_ROW_GAP } from "@/routes/settings/settings.parts";
import { AutoHeightWidget, ButtonWidget, CardWidget, SkeletonRevealWidget, SkeletonRowsWidget, StyledTextWidget, SwapWidget, ToggleSwitchWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { formatMemory, formatPercent, formatRelative } from "@/utils/format.util";

const REFRESH_MS = 3000;
const KNOWN_FAILURES = ["no-card", "timeout", "image-failed", "failed"];

const Card: React.FC<{ card: GpuCard; jobs: GpuJob[]; image: GpuImageState; onShare: (isShared: boolean) => void; onCheck: () => void }> = ({ card, jobs, image, onShare, onCheck }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
	const isChecking = jobs.some(job => job.projectId === null && job.label === "check");
	const busy = jobs.find(job => job.state === "running" && !(job.projectId === null && job.label === "check"));
	const failure = card.check?.message ? (KNOWN_FAILURES.includes(card.check.message) ? t(`settings.gpu.failures.${card.check.message}`) : card.check.message) : t("settings.gpu.failures.no-device");
	const status = isChecking
		? t(image === "building" ? "settings.gpu.check.building" : "settings.gpu.check.running")
		: card.check
			? (card.check.isWorking
				? t("settings.gpu.check.working", { device: card.check.device ?? card.name, when: formatRelative(card.check.at, language) })
				: t("settings.gpu.check.broken", { reason: failure }))
			: null;
	const facts = [
		t(card.isIntegrated ? "settings.gpu.integrated" : "settings.gpu.discrete"),
		card.memoryBytes === null
			? (card.isIntegrated ? t("settings.gpu.shared-memory") : null)
			: card.memoryUsedBytes === null
				? t("settings.gpu.memory", { total: formatMemory(card.memoryBytes, language) })
				: t("settings.gpu.memory-used", { used: formatMemory(card.memoryUsedBytes, language), total: formatMemory(card.memoryBytes, language) }),
		card.load === null ? null : t("settings.gpu.load", { percent: formatPercent(card.load / 100, language) }),
		card.temperature === null ? null : t("settings.gpu.temperature", { degrees: card.temperature }),
		card.id
	].filter(Boolean).join(" · ");

	return (
		<Settings.Row
			title={card.name}
			text={(
				<>
					{facts}
					<AutoHeightWidget>
						{card.issue && (
							<span className={settingsStyles.gpu__issue}>{t(`settings.gpu.issues.${card.issue}`)}</span>
						)}
						{busy && (
							<span className={settingsStyles.gpu__status}>{t("settings.gpu.busy", { task: busy.label, project: busy.projectId ?? "Shelly" })}</span>
						)}
						{status && (
							<span className={card.check && !card.check.isWorking && !isChecking ? settingsStyles.gpu__issue : settingsStyles.gpu__status}>
								<SwapWidget swapKey={status}>{status}</SwapWidget>
							</span>
						)}
					</AutoHeightWidget>
				</>
			)}
		>
			<ButtonWidget
				variant="secondary"
				size="small"
				borderRadius="12px"
				text={t("settings.gpu.check.button")}
				isLoading={isChecking}
				isDisabled={isChecking}
				onClick={onCheck}
			/>
			<ToggleSwitchWidget
				label={t("settings.gpu.share", { name: card.name })}
				isChecked={card.isShared}
				onChange={onShare}
			/>
		</Settings.Row>
	);
}

Card.displayName = "Settings.GpuCard";

const Gpu: React.FC = () => {
	const { t } = useTranslation();
	const [state, setState] = useState<GpuState | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let isActive = true;
		const load = () => void gpuApi.get().then(next => {
			if (!isActive) return;
			setState(next);
			setError(null);
		}).catch(caught => {
			if (isActive) setError(errorMessage(caught));
		});
		load();
		const timer = setInterval(load, REFRESH_MS);
		return () => {
			isActive = false;
			clearInterval(timer);
		}
	}, []);

	const check = async (card: GpuCard) => {
		try {
			setState(await gpuApi.check(card.id));
		} catch (caught) {
			setError(errorMessage(caught));
		}
	}

	const allowHelpers = async (isAllowed: boolean) => {
		const apply = (value: boolean) => setState(current => current && { ...current, helpers: { isAllowed: value, active: current.helpers?.active ?? [] } });
		apply(isAllowed);
		try {
			setState(await gpuApi.helpers(isAllowed));
		} catch (caught) {
			apply(!isAllowed);
			setError(errorMessage(caught));
		}
	}

	const share = async (card: GpuCard, isShared: boolean) => {
		const apply = (value: boolean) => setState(current => current && { ...current, cards: current.cards.map(item => (item.id === card.id ? { ...item, isShared: value } : item)) });
		apply(isShared);
		try {
			setState(await gpuApi.share(card.id, isShared));
		} catch (caught) {
			apply(!isShared);
			setError(errorMessage(caught));
		}
	}

	return (
		<CardWidget title={t("settings.gpu.title")}>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={settingsStyles.text}
			>
				{t("settings.gpu.intro")}
			</StyledTextWidget>
			<SkeletonRevealWidget
				ready={state !== null || error !== null}
				className={settingsStyles.rows}
				skeleton={(
					<SkeletonRowsWidget
						rows={3}
						side={130}
						gap={SKELETON_ROW_GAP}
					/>
				)}
			>
				{state !== null && state.cards.length === 0 && (
					<StyledTextWidget
						size="s14"
						weight="w400"
						className={settingsStyles.text}
					>
						{t("settings.gpu.empty")}
					</StyledTextWidget>
				)}
				{state !== null && state.cards.map(card => (
					<Card
						key={card.id}
						card={card}
						jobs={state.jobs.filter(job => job.cardId === card.id)}
						image={state.image}
						onShare={isShared => void share(card, isShared).catch(() => undefined)}
						onCheck={() => void check(card).catch(() => undefined)}
					/>
				))}
				{state !== null && state.cards.length > 0 && state.helpers && (
					<Settings.Row
						title={t("settings.gpu.helpers")}
						text={(
							<>
								{t("settings.gpu.helpers-text")}
								{state.helpers.active.map(helper => (
									<span
										key={`${helper.name}-${helper.piece}`}
										className={settingsStyles.gpu__status}
									>
										{t("settings.gpu.helper-active", { name: helper.name, project: helper.projectId, piece: helper.piece, pieces: helper.pieces })}
									</span>
								))}
							</>
						)}
					>
						<ToggleSwitchWidget
							label={t("settings.gpu.helpers")}
							isChecked={state.helpers.isAllowed}
							onChange={isAllowed => void allowHelpers(isAllowed).catch(() => undefined)}
						/>
					</Settings.Row>
				)}
			</SkeletonRevealWidget>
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

Gpu.displayName = "Settings.Gpu";

export const GpuSection: React.FC = () => (
	<div className={settingsStyles.gpu__section}>
		<Gpu />
		{IS_AI_READY && <Llm />}
	</div>
);

GpuSection.displayName = "Settings.GpuSection";