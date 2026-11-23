import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import filesStyles from "./files.module.scss";
import { filesApi } from "@/api/files.api";
import { FileEntry } from "@/interfaces/files.interface";
import { ButtonWidget, LoaderSpinnerWidget, PopupWidget, StyledTextWidget } from "@/widget";
import { formatBytes } from "@/utils/format.util";
import { previewKind, TEXT_PREVIEW_BYTES } from "@/utils/file-preview.util";

type State = { status: "loading" } | { status: "ready"; url: string; text: string | null } | { status: "unavailable" } | { status: "failed" };

export const FileViewerPopup: React.FC<{
	volume: string;
	entry: FileEntry | null;
	isDownloading: boolean;
	onDownload: (entry: FileEntry) => void;
	onClose: () => void;
}> = ({ volume, entry, isDownloading, onDownload, onClose }) => {
	const { t, i18n } = useTranslation();
	const [state, setState] = useState<State>({ status: "loading" });
	const kind = entry ? previewKind(entry.name) : null;

	useEffect(() => {
		if (!entry || !kind) return;
		let isActive = true;
		let opened: string | null = null;
		setState({ status: "loading" });
		void (async () => {
			const url = await filesApi.previewOpen(volume, entry.path).catch(() => null);
			if (!isActive) {
				if (url) filesApi.previewClose(url);
				return;
			}
			if (!url) return setState({ status: "unavailable" });
			opened = url;
			if (kind !== "text") return setState({ status: "ready", url, text: null });
			const response = await fetch(url, { headers: { range: `bytes=0-${TEXT_PREVIEW_BYTES - 1}` } }).catch(() => null);
			const text = response?.ok ? await response.text().catch(() => null) : null;
			if (isActive) setState(text === null ? { status: "failed" } : { status: "ready", url, text });
		})();
		return () => {
			isActive = false;
			if (opened) filesApi.previewClose(opened);
		}
	}, [volume, entry?.path, kind]);

	const fail = () => setState({ status: "failed" });

	const body = (() => {
		if (state.status === "loading") {
			return (
				<LoaderSpinnerWidget
					size={28}
					borderWidth={3}
				/>
			);
		}
		if (state.status !== "ready") {
			return (
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={filesStyles.viewer__message}
				>
					{t(state.status === "unavailable" ? "files.viewer.unavailable" : "files.viewer.failed")}
				</StyledTextWidget>
			);
		}
		if (kind === "image") {
			return (
				<img
					src={state.url}
					alt={entry?.name ?? ""}
					className={filesStyles.viewer__media}
					onError={fail}
				/>
			);
		}
		if (kind === "video") {
			return (
				<video
					src={state.url}
					controls
					autoPlay
					className={filesStyles.viewer__media}
					onError={fail}
				/>
			);
		}
		if (kind === "audio") {
			return (
				<audio
					src={state.url}
					controls
					autoPlay
					className={filesStyles.viewer__audio}
					onError={fail}
				/>
			);
		}
		if (kind === "pdf") {
			return (
				<iframe
					src={state.url}
					title={entry?.name ?? ""}
					className={filesStyles.viewer__document}
				/>
			);
		}
		return (
			<>
				<pre className={filesStyles.viewer__text}>{state.text}</pre>
				{entry && entry.sizeBytes > TEXT_PREVIEW_BYTES && (
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={filesStyles.viewer__message}
					>
						{t("files.viewer.cut", { size: formatBytes(TEXT_PREVIEW_BYTES, i18n.language) })}
					</StyledTextWidget>
				)}
			</>
		);
	})();

	return (
		<PopupWidget
			isOpen={!!entry && !!kind}
			title={entry?.name ?? ""}
			subtitle={entry ? formatBytes(entry.sizeBytes, i18n.language) : undefined}
			closeLabel={t("files.viewer.close")}
			size="wide"
			footer={entry && (
				<>
					<ButtonWidget
						variant="secondary"
						borderRadius="12px"
						text={t("files.viewer.close")}
						onClick={onClose}
					/>
					<ButtonWidget
						variant="primary"
						borderRadius="12px"
						text={t("files.actions.download")}
						isLoading={isDownloading}
						onClick={() => onDownload(entry)}
					/>
				</>
			)}
			onClose={onClose}
		>
			<div className={filesStyles.viewer}>{body}</div>
		</PopupWidget>
	);
}