import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import overviewStyles from "./overview.module.scss";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { overviewApi } from "@/api/overview.api";
import { Overview as OverviewData } from "@/interfaces/overview.interface";
import { Overview } from "@/routes/overview/overview.parts";
import { ButtonWidget, NoticeWidget } from "@/widget";

const greetingKey = (): string => {
	const hour = new Date().getHours();
	return hour < 5 ? "night" : hour < 12 ? "morning" : hour < 18 ? "day" : "evening";
}

export const OverviewRoute: React.FC = () => {
	const { t } = useTranslation();
	const [data, setData] = useState<OverviewData | null>(null);
	const load = useCallback(async () => {
		setData(await overviewApi.get());
	}, []);
	const { status } = useRealtimeNode("overview", load);

	return (
		<main className={overviewStyles.overview}>
			<div className={overviewStyles.overview__hello}>
				<h1>{t(`overview.greeting.${greetingKey()}`)}</h1>
				<p>{t("overview.subtitle")}</p>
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
					{t("overview.failed")}
				</NoticeWidget>
			)}
			{!data && status !== "error" && <Overview.Skeleton />}
			{data && (
				<>
					<Overview.Stats data={data} />
					<div className={overviewStyles.overview__grid}>
						<Overview.Projects data={data} />
						<Overview.Tasks data={data} />
						<Overview.Storage data={data} />
					</div>
					<div className={overviewStyles.overview__grid}>
						<Overview.Actions />
						<Overview.Cpu data={data} />
						<Overview.Files data={data} />
					</div>
				</>
			)}
		</main>
	);
}