import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import settingsStyles from "./settings.module.scss";
import { gpuApi } from "@/api/gpu.api";
import { GpuCard, GpuState } from "@/interfaces/gpu.interface";
import { Settings } from "@/routes/settings/settings.parts";
import { CardWidget, CrossfadeWidget, LoaderSpinnerWidget, StyledTextWidget, ToggleSwitchWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { formatMemory, formatPercent } from "@/utils/format.util";

const REFRESH_MS = 3000;

const Card: React.FC<{ card: GpuCard; onShare: (isShared: boolean) => void }> = ({ card, onShare }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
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
					{card.issue && (
						<span className={settingsStyles.gpu__issue}>{t(`settings.gpu.issues.${card.issue}`)}</span>
					)}
				</>
			)}
		>
			<ToggleSwitchWidget
				label={t("settings.gpu.share", { name: card.name })}
				isChecked={card.isShared}
				onChange={onShare}
			/>
		</Settings.Row>
	);
}

Card.displayName = "Settings.GpuCard";

export const Gpu: React.FC = () => {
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

	const share = async (card: GpuCard, isShared: boolean) => {
		const apply = (value: boolean) => setState(current => current && { cards: current.cards.map(item => (item.id === card.id ? { ...item, isShared: value } : item)) });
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
			<CrossfadeWidget swapKey={state === null ? (error ? "error" : "loading") : state.cards.length === 0 ? "empty" : "cards"}>
				{state === null && !error && (
					<LoaderSpinnerWidget
						size={20}
						borderWidth={2}
					/>
				)}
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
						onShare={isShared => void share(card, isShared).catch(() => undefined)}
					/>
				))}
			</CrossfadeWidget>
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