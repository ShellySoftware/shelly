import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import overviewStyles from "./overview.module.scss";
import { useCachedState } from "@/hooks/cached-state.use";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { useRevealOnce } from "@/hooks/reveal.use";
import { overviewApi } from "@/api/overview.api";
import { Overview as OverviewData } from "@/interfaces/overview.interface";
import { Overview } from "@/routes/overview/overview.parts";
import { ButtonWidget, NoticeWidget, RevealWidget, SkeletonRevealWidget } from "@/widget";

const greetingKey = (): string => {
	const hour = new Date().getHours();
	return hour < 5 ? "night" : hour < 12 ? "morning" : hour < 18 ? "day" : "evening";
}

export const OverviewRoute: React.FC = () => {
	const { t } = useTranslation();
	const [data, setData] = useCachedState<OverviewData>("overview");
	const load = useCallback(async () => {
		setData(await overviewApi.get());
	}, []);
	const { status } = useRealtimeNode("overview", load);
	const isRevealed = useRevealOnce("section", "overview", !!data);

	return (
		<main className={overviewStyles.overview}>
			<div className={overviewStyles.overview__hello}>
				<h1>{t(`overview.greeting.${greetingKey()}`)}</h1>
				<p>{t("overview.subtitle")}</p>
			</div>
			<RevealWidget isOpen={status === "error" && !data}>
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
					{t("overview.failed")}
				</NoticeWidget>
			</RevealWidget>
			<SkeletonRevealWidget
				ready={isRevealed && !!data}
				skeleton={status === "error" ? null : <Overview.Skeleton />}
			>
				{data && (
					<>
						<Overview.Stats data={data} />
						<div className={overviewStyles.overview__grid}>
							<Overview.Projects data={data} />
							<Overview.Tasks data={data} />
							<Overview.Storage data={data} />
						</div>
						<div className={overviewStyles.overview__grid}>
							<Overview.Actions data={data} />
							<Overview.Load data={data} />
							<Overview.Files data={data} />
						</div>
					</>
				)}
			</SkeletonRevealWidget>
		</main>
	);
}