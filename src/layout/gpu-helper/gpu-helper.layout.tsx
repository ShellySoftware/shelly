import React from "react";
import { useTranslation } from "react-i18next";
import gpuHelperStyles from "./gpu-helper.module.scss";
import { gpuHelperApi } from "@/api/gpu-helper.api";
import { useGpuHelper } from "@/hooks/gpu-helper.use";
import { ButtonWidget, CrossfadeWidget, NoticeWidget, RevealWidget } from "@/widget";
import { formatPercent, formatSpan } from "@/utils/format.util";

const VISIBLE = new Set(["offer", "preparing", "installing", "downloading", "working", "paused", "error"]);

export const GpuHelperBar: React.FC = () => {
	const { t, i18n } = useTranslation();
	const { status, apply } = useGpuHelper();
	const isOpen = !!status && VISIBLE.has(status.state);

	const text = (() => {
		if (!status) return null;
		const percent = (value: number | null) => formatPercent(value ?? 0, i18n.language);
		switch (status.state) {
			case "offer":
				return status.offer?.etaSeconds
					? t("gpuHelper.offer", { project: status.offer.projectId, left: formatSpan(status.offer.etaSeconds, i18n.language) })
					: t("gpuHelper.offer-short", { project: status.offer?.projectId ?? "" });
			case "preparing":
				return t("gpuHelper.preparing");
			case "installing":
				return t("gpuHelper.installing", { percent: percent(status.install) });
			case "downloading":
				return t("gpuHelper.downloading", { percent: percent(status.install) });
			case "working":
				return [
					t("gpuHelper.working", { card: status.card || t("gpuHelper.this-card") }),
					status.piece && status.pieces ? t("gpuHelper.piece", { piece: status.piece, pieces: status.pieces }) : null,
					status.fps ? t("gpuHelper.fps", { fps: new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(status.fps) }) : null
				].filter(Boolean).join(" · ");
			case "paused":
				return t("gpuHelper.paused");
			case "error":
				return t("gpuHelper.error", { reason: status.error ?? "" });
			default:
				return null;
		}
	})();

	const action = status?.state === "offer" ? (
		<span className={gpuHelperStyles.actions}>
			<ButtonWidget
				variant="secondary"
				size="small"
				borderRadius="12px"
				text={t("gpuHelper.help")}
				onClick={() => apply(gpuHelperApi.start())}
			/>
			<ButtonWidget
				variant="secondary"
				size="small"
				borderRadius="12px"
				text={t("gpuHelper.always")}
				onClick={() => apply(gpuHelperApi.setAuto(true).then(() => gpuHelperApi.start()))}
			/>
			<ButtonWidget
				variant="secondary"
				size="small"
				borderRadius="12px"
				text={t("gpuHelper.not-now")}
				onClick={() => apply(gpuHelperApi.dismiss())}
			/>
		</span>
	) : (
		<ButtonWidget
			variant="secondary"
			size="small"
			borderRadius="12px"
			text={t(status?.state === "error" ? "gpuHelper.close" : "gpuHelper.stop")}
			onClick={() => apply(gpuHelperApi.stop())}
		/>
	);

	return (
		<RevealWidget isOpen={isOpen}>
			<div className={gpuHelperStyles.bar}>
				<CrossfadeWidget swapKey={status?.state === "offer" ? "offer" : status?.state === "error" ? "error" : "help"}>
					<NoticeWidget
						tone={status?.state === "error" ? "warning" : "neutral"}
						action={isOpen ? action : null}
					>
						{text}
					</NoticeWidget>
				</CrossfadeWidget>
			</div>
		</RevealWidget>
	);
}