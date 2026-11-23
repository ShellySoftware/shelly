import React, { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { PlusIcon } from "@/assets/icons/custom";
import filesStyles from "./files.module.scss";
import { useCachedState } from "@/hooks/cached-state.use";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { useRevealOnce } from "@/hooks/reveal.use";
import { dialogApi } from "@/api/dialog.api";
import { filesApi } from "@/api/files.api";
import { FileEntry, FileShare, FileUpload, FileVolume, TrashEntry } from "@/interfaces/files.interface";
import { Files } from "@/routes/files/files.parts";
import {
	ButtonWidget, CardWidget, InputFloatingWidget, InputSearchWidget, NoticeWidget, PopupWidget, RevealWidget, SelectOptionWidget, SkeletonRevealWidget,
	StyledTextWidget
} from "@/widget";
import { errorMessage } from "@/utils/api-error.util";

type Naming = { mode: "folder" } | { mode: "rename"; entry: FileEntry }

const SHARE_DAYS = ["1", "7", "30"];

export const FilesRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const [params, setParams] = useSearchParams();
	const [volumes, setVolumes] = useCachedState<FileVolume[]>("files");
	const [reloads, setReloads] = useState(0);
	const [selected, setSelected] = useState<string | null>(null);
	const [query, setQuery] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isRemoving, setIsRemoving] = useState(false);
	const [isUploading, setIsUploading] = useState(false);
	const [restoring, setRestoring] = useState<number | null>(null);
	const [naming, setNaming] = useState<Naming | null>(null);
	const [name, setName] = useState("");
	const [nameError, setNameError] = useState<string | null>(null);
	const [isNaming, setIsNaming] = useState(false);
	const [sharing, setSharing] = useState<FileEntry | null>(null);
	const [shareDays, setShareDays] = useState("7");
	const [share, setShare] = useState<FileShare | null>(null);
	const [isSharing, setIsSharing] = useState(false);
	const [isCopied, setIsCopied] = useState(false);
	const [isEmptying, setIsEmptying] = useState(false);
	const [isConfirmingEmpty, setIsConfirmingEmpty] = useState(false);
	const nameRef = useRef<HTMLInputElement>(null);
	const uploadRef = useRef<HTMLInputElement>(null);
	const [isDownloading, setIsDownloading] = useState(false);
	const load = useCallback(async () => {
		setVolumes(await filesApi.volumes());
	}, []);
	const { status } = useRealtimeNode("files", load);
	const isRevealed = useRevealOnce("section", "files", !!volumes);
	const volume = params.get("volume") ?? volumes?.[0]?.name ?? "";
	const path = params.get("path") ?? "";
	const isTrash = params.get("view") === "trash";
	const [entries, setEntries] = useCachedState<FileEntry[]>(`files:${volume}:${path}`);
	const [trash, setTrash] = useCachedState<TrashEntry[]>(`files-trash:${volume}`);

	useEffect(() => {
		if (!volume) return;
		let isActive = true;
		setError(null);
		const request = isTrash ? filesApi.trash(volume).then(items => isActive && setTrash(items)) : filesApi.list(volume, path).then(items => isActive && setEntries(items));
		void request.catch(caught => isActive && setError(errorMessage(caught)));
		return () => {
			isActive = false;
		}
	}, [volume, path, isTrash, reloads]);

	useEffect(() => {
		setSelected(null);
		setQuery("");
	}, [volume, path, isTrash]);

	useEffect(() => {
		if (naming) nameRef.current?.focus();
	}, [naming]);

	const open = (next: { volume?: string; path?: string; isTrash?: boolean }) => {
		setParams({
			volume: next.volume ?? volume,
			...(next.path ? { path: next.path } : {}),
			...(next.isTrash ? { view: "trash" } : {})
		});
	}

	const reload = () => setReloads(current => current + 1);
	const needle = query.trim().toLowerCase();
	const shown = (entries ?? []).filter(entry => entry.name.toLowerCase().includes(needle)).sort((first, second) => (
		first.kind === second.kind ? first.name.localeCompare(second.name, i18n.language) : first.kind === "folder" ? -1 : 1
	));
	const selectedEntry = entries?.find(entry => entry.path === selected) ?? null;
	const entered = name.trim();
	const isNameValid = !!entered && !/[\\/]/.test(entered) && entered !== "." && entered !== "..";

	const remove = async (entry: FileEntry) => {
		setIsRemoving(true);
		setError(null);
		try {
			await filesApi.remove(volume, entry.path);
			setSelected(null);
			reload();
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsRemoving(false);
		}
	}

	const submitName = async () => {
		if (!naming || !isNameValid || isNaming) return;
		setIsNaming(true);
		setNameError(null);
		try {
			const target = path ? `${path}/${entered}` : entered;
			if (naming.mode === "folder") await filesApi.createFolder(volume, target);
			else if (target !== naming.entry.path) await filesApi.rename(volume, naming.entry.path, target);
			setNaming(null);
			setSelected(target);
			reload();
		} catch (caught) {
			setNameError(errorMessage(caught));
		} finally {
			setIsNaming(false);
		}
	}

	const download = async (entry: FileEntry) => {
		setIsDownloading(true);
		setError(null);
		try {
			await filesApi.download(volume, entry.path, t("files.download-title"));
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsDownloading(false);
		}
	}

	const pickAndUpload = async () => {
		const picked = await dialogApi.pickFiles(t("files.upload-title")).catch(() => []);
		await upload(picked);
	}

	const upload = async (files: FileList | FileUpload[] | null) => {
		if (!files || files.length === 0) return;
		setIsUploading(true);
		setError(null);
		try {
			await filesApi.upload(volume, path, [...files].map(file => ({
				name: file.name,
				sizeBytes: "sizeBytes" in file ? file.sizeBytes : file.size,
				path: "path" in file && typeof file.path === "string" ? file.path : undefined
			})));
			reload();
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsUploading(false);
		}
	}

	const createShare = async () => {
		if (!sharing) return;
		setIsSharing(true);
		try {
			setShare(await filesApi.share(volume, sharing.path, Number(shareDays)));
		} finally {
			setIsSharing(false);
		}
	}

	const restore = async (item: TrashEntry) => {
		setRestoring(item.id);
		setError(null);
		try {
			await filesApi.restore(item.id);
			reload();
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setRestoring(null);
		}
	}

	const emptyTrash = async () => {
		setIsEmptying(true);
		try {
			await filesApi.emptyTrash(volume);
			setIsConfirmingEmpty(false);
			reload();
		} finally {
			setIsEmptying(false);
		}
	}

	const startShare = (entry: FileEntry) => {
		setShare(null);
		setIsCopied(false);
		setSharing(entry);
	}

	const startRename = (entry: FileEntry) => {
		setNameError(null);
		setName(entry.name);
		setNaming({ mode: "rename", entry });
	}

	return (
		<main>
			<div className={filesStyles.files__hello}>
				<h1>{t("files.title")}</h1>
				<p>{t("files.subtitle")}</p>
			</div>
			{status === "error" && !volumes && (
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
					{t("files.failed")}
				</NoticeWidget>
			)}
			<SkeletonRevealWidget
				ready={isRevealed && !!volumes}
				skeleton={status === "error" ? null : <Files.Skeleton />}
			>
				{volumes && (
					<div className={filesStyles.files__grid}>
						<Files.Places
							volumes={volumes}
							volume={volume}
							isTrash={isTrash}
							onOpen={(opened, trashOpened) => open({ volume: opened, isTrash: trashOpened })}
						/>
						<CardWidget className={isTrash ? filesStyles.files__wide : undefined}>
							{isTrash ? (
								<div className={filesStyles.toolbar}>
									<StyledTextWidget
										as="h2"
										size="s16"
										weight="w600"
										className={filesStyles.toolbar__title}
									>
										{t("files.trash.heading", { volume })}
									</StyledTextWidget>
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										text={t("files.trash.empty")}
										isDisabled={!trash || trash.length === 0}
										onClick={() => setIsConfirmingEmpty(true)}
									/>
								</div>
							) : (
								<div className={filesStyles.toolbar}>
									<Files.Breadcrumbs
										volume={volume}
										path={path}
										onOpen={opened => open({ path: opened })}
									/>
									<InputSearchWidget
										borderRadius="12px"
										size="small"
										value={query}
										placeholder={t("files.search")}
										clearLabel={t("files.search-clear")}
										className={filesStyles.toolbar__search}
										onChange={setQuery}
									/>
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										icon={PlusIcon}
										text={t("files.new-folder")}
										onClick={() => {
											setNameError(null);
											setName("");
											setNaming({ mode: "folder" });
										}}
									/>
									<ButtonWidget
										variant="primary"
										size="small"
										borderRadius="12px"
										text={t("files.upload")}
										isLoading={isUploading}
										onClick={() => (dialogApi.isAvailable() ? void pickAndUpload() : uploadRef.current?.click())}
									/>
									<input
										ref={uploadRef}
										hidden
										multiple
										type="file"
										onChange={event => {
											void upload(event.target.files);
											event.target.value = "";
										}}
									/>
								</div>
							)}
							<RevealWidget isOpen={!!error}>
								<div className={filesStyles.error}>
									<NoticeWidget>{error}</NoticeWidget>
								</div>
							</RevealWidget>
							{(isTrash ? !trash : !entries) && !error && <Files.Rows />}
							{isTrash && trash && (trash.length > 0 ? (
								<Files.Trash
									items={trash}
									busy={restoring}
									onRestore={item => void restore(item)}
								/>
							) : (
								<StyledTextWidget
									size="s14"
									weight="w400"
									className={filesStyles.empty}
								>
									{t("files.trash.none")}
								</StyledTextWidget>
							))}
							{!isTrash && entries && (shown.length > 0 ? (
								<Files.List
									entries={shown}
									selected={selected}
									onSelect={setSelected}
									onOpen={entry => open({ path: entry.path })}
									onShare={startShare}
									onRename={startRename}
									onRemove={entry => void remove(entry)}
								/>
							) : (
								<StyledTextWidget
									size="s14"
									weight="w400"
									className={filesStyles.empty}
								>
									{t(needle ? "files.list.not-found" : "files.list.empty")}
								</StyledTextWidget>
							))}
							{isTrash && (
								<StyledTextWidget
									size="s12"
									weight="w400"
									className={filesStyles.note}
								>
									{t("files.trash.note")}
								</StyledTextWidget>
							)}
						</CardWidget>
						{!isTrash && (
							<Files.Details
								entry={selectedEntry}
								folder={{
									name: path ? path.slice(path.lastIndexOf("/") + 1) : volume,
									items: entries?.length ?? 0,
									sizeBytes: (entries ?? []).reduce((sum, entry) => sum + entry.sizeBytes, 0)
								}}
								isBusy={isRemoving}
								isDownloading={isDownloading}
								onOpen={entry => open({ path: entry.path })}
								onDownload={entry => void download(entry)}
								onShare={startShare}
								onRename={startRename}
								onRemove={entry => void remove(entry)}
							/>
						)}
					</div>
				)}
			</SkeletonRevealWidget>
			<PopupWidget
				isOpen={!!naming}
				title={t(naming?.mode === "rename" ? "files.rename.title" : "files.folder.title")}
				subtitle={naming?.mode === "rename" ? naming.entry.name : undefined}
				closeLabel={t("files.close")}
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("files.cancel")}
							onClick={() => setNaming(null)}
						/>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							type="submit"
							form="files-name-form"
							text={t(naming?.mode === "rename" ? "files.rename.submit" : "files.folder.submit")}
							isLoading={isNaming}
							isDisabled={!isNameValid}
						/>
					</>
				)}
				onClose={() => setNaming(null)}
			>
				{naming && (
					<form
						id="files-name-form"
						className={filesStyles.popup__form}
						onSubmit={event => {
							event.preventDefault();
							void submitName();
						}}
					>
						<InputFloatingWidget
							ref={nameRef}
							type="text"
							name="name"
							placeholder={t("files.name")}
							value={name}
							isError={!!entered && !isNameValid}
							errorMessage={entered && !isNameValid ? t("files.name-invalid") : undefined}
							onChange={event => {
								setNameError(null);
								setName(event.target.value);
							}}
						/>
						<RevealWidget isOpen={!!nameError}>
							<NoticeWidget>{nameError}</NoticeWidget>
						</RevealWidget>
					</form>
				)}
			</PopupWidget>
			<PopupWidget
				isOpen={!!sharing}
				title={t("files.share.title")}
				subtitle={sharing?.name}
				closeLabel={t("files.close")}
				footer={share ? (
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("files.share.done")}
							onClick={() => setSharing(null)}
						/>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							text={t(isCopied ? "files.share.copied" : "files.share.copy")}
							onClick={() => void navigator.clipboard.writeText(share.url).then(() => setIsCopied(true)).catch(() => undefined)}
						/>
					</>
				) : (
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("files.cancel")}
							onClick={() => setSharing(null)}
						/>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							text={t("files.share.create")}
							isLoading={isSharing}
							onClick={() => void createShare().catch(() => undefined)}
						/>
					</>
				)}
				onClose={() => setSharing(null)}
			>
				{sharing && (
					<div className={filesStyles.popup__form}>
						{share ? (
							<>
								<pre
									data-selectable
									className={filesStyles.share__url}
								>
									{share.url}
								</pre>
								<StyledTextWidget
									size="s12"
									weight="w400"
									className={filesStyles.text}
								>
									{t("files.share.expires", { time: t("files.share.days-value", { count: Number(shareDays) }) })}
								</StyledTextWidget>
							</>
						) : (
							<>
								<SelectOptionWidget
									label={t("files.share.days")}
									options={SHARE_DAYS.map(value => ({ value, label: t("files.share.days-value", { count: Number(value) }) }))}
									value={shareDays}
									onChange={setShareDays}
								/>
								<StyledTextWidget
									size="s12"
									weight="w400"
									className={filesStyles.text}
								>
									{t("files.share.hint")}
								</StyledTextWidget>
							</>
						)}
					</div>
				)}
			</PopupWidget>
			<PopupWidget
				isOpen={isConfirmingEmpty}
				title={t("files.trash.confirm-title")}
				subtitle={volume}
				closeLabel={t("files.close")}
				tone="danger"
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("files.cancel")}
							onClick={() => setIsConfirmingEmpty(false)}
						/>
						<ButtonWidget
							variant="danger"
							borderRadius="12px"
							text={t("files.trash.empty")}
							isLoading={isEmptying}
							onClick={() => void emptyTrash().catch(() => undefined)}
						/>
					</>
				)}
				onClose={() => setIsConfirmingEmpty(false)}
			>
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={filesStyles.text}
				>
					{t("files.trash.confirm-text", { count: trash?.length ?? 0 })}
				</StyledTextWidget>
			</PopupWidget>
		</main>
	);
}