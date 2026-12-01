import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import viewerStyles from "./viewer.module.scss";
import { CodeText } from "./text.viewer";
import { fetchRange, fetchText, ViewerProps } from "./viewer.shared";
import { ButtonWidget, StyledTextWidget } from "@/widget";
import { formatBytes } from "@/utils/format.util";
import { TEXT_PREVIEW_BYTES, typeLabel } from "@/utils/file-preview.util";

const SNIFF_BYTES = 8192;

export const UnknownViewer: React.FC<ViewerProps> = ({ url, entry, volume }) => {
	const { t, i18n } = useTranslation();
	const [text, setText] = useState<string | null>(null);
	const [state, setState] = useState<"idle" | "loading" | "binary">("idle");

	const showText = async () => {
		setState("loading");
		const head = await fetchRange(url, 0, SNIFF_BYTES - 1).catch(() => null);
		if (!head || head.includes(0)) {
			setState("binary");
			return;
		}
		setText(await fetchText(url, TEXT_PREVIEW_BYTES).catch(() => null));
		setState("idle");
	}

	if (text !== null) {
		return (
			<CodeText
				name={`${entry.name}.txt`}
				path={entry.path}
				text={text}
				sizeBytes={entry.sizeBytes}
			/>
		);
	}

	return (
		<div className={viewerStyles.center}>
			<span className={viewerStyles.unknown__icon}>{typeLabel(entry.name).slice(0, 6)}</span>
			<StyledTextWidget
				size="s16"
				weight="w600"
			>
				{t("files.viewer.unknown.title")}
			</StyledTextWidget>
			<StyledTextWidget
				size="s14"
				weight="w400"
				className={viewerStyles.message}
			>
				{t(state === "binary" ? "files.viewer.unknown.binary" : "files.viewer.unknown.text")}
			</StyledTextWidget>
			<dl className={viewerStyles.unknown__facts}>
				<dt>{t("files.viewer.unknown.size")}</dt>
				<dd>{formatBytes(entry.sizeBytes, i18n.language)}</dd>
				<dt>{t("files.viewer.unknown.modified")}</dt>
				<dd>{new Intl.DateTimeFormat(i18n.language, { dateStyle: "long", timeStyle: "short" }).format(entry.modifiedAt)}</dd>
				<dt>{t("files.viewer.unknown.path")}</dt>
				<dd className={viewerStyles.mono}>{`${volume}/${entry.path}`}</dd>
			</dl>
			{state !== "binary" && (
				<ButtonWidget
					variant="secondary"
					borderRadius="12px"
					text={t("files.viewer.unknown.as-text")}
					isLoading={state === "loading"}
					onClick={() => void showText()}
				/>
			)}
		</div>
	);
}

UnknownViewer.displayName = "Viewer.Unknown";