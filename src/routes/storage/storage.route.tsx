import clsx from "clsx";
import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import storageStyles from "./storage.module.scss";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { storageApi } from "@/api/storage.api";
import { Disk, Storage as StorageData, RemoteStorage, RemoteStorageForm, Snapshot } from "@/interfaces/storage.interface";
import { Storage } from "@/routes/storage/storage.parts";
import { ButtonWidget, NoticeWidget, PopupWidget, StyledTextWidget, TooltipWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { formatRelative, pickLocalized } from "@/utils/format.util";

const EMPTY_REMOTE: RemoteStorageForm = { name: "", account: "", bucket: "", accessKeyId: "", secretAccessKey: "" }

export const StorageRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const [data, setData] = useState<StorageData | null>(null);
	const [details, setDetails] = useState<Disk | null>(null);
	const [isAdding, setIsAdding] = useState(false);
	const [restoring, setRestoring] = useState<Snapshot | null>(null);
	const [isCreating, setIsCreating] = useState(false);
	const [isRollingBack, setIsRollingBack] = useState(false);
	const [remoteForm, setRemoteForm] = useState<RemoteStorageForm | null>(null);
	const [remoteError, setRemoteError] = useState<string | null>(null);
	const [isConnecting, setIsConnecting] = useState(false);
	const [removing, setRemoving] = useState<RemoteStorage | null>(null);
	const [isDisconnecting, setIsDisconnecting] = useState(false);
	const load = useCallback(async () => {
		setData(await storageApi.get());
	}, []);
	const { status } = useRealtimeNode("storage", load);

	const createSnapshot = async () => {
		setIsCreating(true);
		try {
			const snapshot = await storageApi.snapshot();
			setData(current => current && { ...current, snapshots: [snapshot, ...current.snapshots] });
		} finally {
			setIsCreating(false);
		}
	}

	const rollback = async (snapshot: Snapshot) => {
		setIsRollingBack(true);
		try {
			await storageApi.rollback(snapshot.name);
			setData(current => current && { ...current, snapshots: current.snapshots.filter(item => item.createdAt <= snapshot.createdAt) });
			setRestoring(null);
		} finally {
			setIsRollingBack(false);
		}
	}

	const connectRemote = async () => {
		if (!remoteForm || isConnecting || Object.values(remoteForm).some(value => !value.trim())) return;
		setIsConnecting(true);
		setRemoteError(null);
		try {
			const remote = await storageApi.connectRemote(remoteForm);
			setData(current => current && { ...current, remotes: [...current.remotes, remote] });
			setRemoteForm(null);
		} catch (caught) {
			setRemoteError(errorMessage(caught));
		} finally {
			setIsConnecting(false);
		}
	}

	const disconnectRemote = async (remote: RemoteStorage) => {
		setIsDisconnecting(true);
		try {
			await storageApi.disconnectRemote(remote.id);
			setData(current => current && { ...current, remotes: current.remotes.filter(item => item.id !== remote.id) });
			setRemoving(null);
		} finally {
			setIsDisconnecting(false);
		}
	}

	return (
		<main>
			<div className={storageStyles.storage__hello}>
				<h1>{t("storage.title")}</h1>
				<p>{t("storage.subtitle", { pool: data?.pool.name ?? "tank" })}</p>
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
					{t("storage.failed")}
				</NoticeWidget>
			)}
			{!data && status !== "error" && <Storage.Skeleton />}
			{data && (
				<>
					{!data.pool.isMirrored && <Storage.Banner onAdd={() => setIsAdding(true)} />}
					<div className={storageStyles.storage__grid}>
						<Storage.Pool
							data={data}
							onDetails={setDetails}
						/>
						<Storage.Snapshots
							snapshots={data.snapshots}
							isCreating={isCreating}
							onCreate={() => void createSnapshot().catch(() => undefined)}
							onRestore={setRestoring}
						/>
						<Storage.Remotes
							remotes={data.remotes}
							onConnect={() => {
								setRemoteError(null);
								setRemoteForm(EMPTY_REMOTE);
							}}
							onDisconnect={setRemoving}
						/>
					</div>
				</>
			)}
			<PopupWidget
				isOpen={!!details}
				title={details?.model ?? ""}
				subtitle={details ? t("storage.details.subtitle", { device: details.device }) : undefined}
				closeLabel={t("storage.close")}
				onClose={() => setDetails(null)}
			>
				{details && (
					<div className={storageStyles.popup__body}>
						<div className={storageStyles.attributes}>
							{details.attributes.map(attribute => (
								<div
									key={attribute.id}
									className={clsx(storageStyles.attribute, { [storageStyles["attribute--bad"]]: attribute.isBad })}
								>
									<StyledTextWidget
										size="s12"
										weight="w500"
										className={storageStyles.attribute__id}
									>
										{attribute.id}
									</StyledTextWidget>
									<StyledTextWidget
										size="s14"
										weight="w400"
									>
										{attribute.name}
									</StyledTextWidget>
									<StyledTextWidget
										size="s14"
										weight="w600"
									>
										{attribute.value}
									</StyledTextWidget>
								</div>
							))}
						</div>
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={storageStyles.popup__text}
						>
							{t("storage.details.hint")}
						</StyledTextWidget>
					</div>
				)}
			</PopupWidget>
			<PopupWidget
				isOpen={isAdding}
				title={t("storage.add.title")}
				subtitle={t("storage.add.subtitle")}
				closeLabel={t("storage.close")}
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("storage.cancel")}
							onClick={() => setIsAdding(false)}
						/>
						<TooltipWidget text={t("storage.add.soon")}>
							<ButtonWidget
								variant="primary"
								borderRadius="12px"
								text={t("storage.add.mirror")}
								isDisabled
							/>
						</TooltipWidget>
					</>
				)}
				onClose={() => setIsAdding(false)}
			>
				<div className={storageStyles.popup__body}>
					{data && data.freeDisks.length > 0 ? (
						<>
							<StyledTextWidget
								size="s14"
								weight="w500"
							>
								{t("storage.add.found")}
							</StyledTextWidget>
							{data.freeDisks.map(disk => (
								<Storage.Disk
									key={disk.id}
									disk={disk}
								/>
							))}
							<NoticeWidget tone="warning">{t("storage.add.warning")}</NoticeWidget>
						</>
					) : (
						<StyledTextWidget
							size="s14"
							weight="w400"
							className={storageStyles.popup__text}
						>
							{t("storage.add.none")}
						</StyledTextWidget>
					)}
				</div>
			</PopupWidget>
			<PopupWidget
				isOpen={!!restoring}
				title={t("storage.rollback.title")}
				subtitle={restoring?.name}
				closeLabel={t("storage.close")}
				tone="danger"
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("storage.cancel")}
							onClick={() => setRestoring(null)}
						/>
						<ButtonWidget
							variant="danger"
							borderRadius="12px"
							text={t("storage.rollback.confirm")}
							isLoading={isRollingBack}
							onClick={() => restoring && void rollback(restoring).catch(() => undefined)}
						/>
					</>
				)}
				onClose={() => setRestoring(null)}
			>
				{restoring && data && (
					<StyledTextWidget
						size="s14"
						weight="w400"
						className={storageStyles.popup__text}
					>
						{t("storage.rollback.text", { pool: data.pool.name, time: formatRelative(restoring.createdAt, i18n.language) })}
					</StyledTextWidget>
				)}
			</PopupWidget>
			<PopupWidget
				isOpen={!!remoteForm}
				title={t("storage.remotes.form.title")}
				subtitle={t("storage.remotes.form.subtitle")}
				closeLabel={t("storage.close")}
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("storage.cancel")}
							onClick={() => setRemoteForm(null)}
						/>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							type="submit"
							form="storage-remote-form"
							text={t("storage.remotes.form.submit")}
							isLoading={isConnecting}
							isDisabled={!remoteForm || Object.values(remoteForm).some(value => !value.trim())}
						/>
					</>
				)}
				onClose={() => setRemoteForm(null)}
			>
				{remoteForm && (
					<Storage.RemoteForm
						id="storage-remote-form"
						form={remoteForm}
						error={remoteError}
						onChange={form => {
							setRemoteError(null);
							setRemoteForm(form);
						}}
						onSubmit={() => void connectRemote()}
					/>
				)}
			</PopupWidget>
			<PopupWidget
				isOpen={!!removing}
				title={t("storage.remotes.remove.title")}
				subtitle={removing?.name}
				closeLabel={t("storage.close")}
				tone="danger"
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("storage.cancel")}
							onClick={() => setRemoving(null)}
						/>
						<ButtonWidget
							variant="danger"
							borderRadius="12px"
							text={t("storage.remotes.remove.confirm")}
							isLoading={isDisconnecting}
							onClick={() => removing && void disconnectRemote(removing).catch(() => undefined)}
						/>
					</>
				)}
				onClose={() => setRemoving(null)}
			>
				{removing && (
					<div className={storageStyles.popup__body}>
						<StyledTextWidget
							size="s14"
							weight="w400"
							className={storageStyles.popup__text}
						>
							{t("storage.remotes.remove.text", { name: removing.name, bucket: removing.bucket })}
						</StyledTextWidget>
						{removing.projects.length > 0 && (
							<NoticeWidget tone="warning">
								{t("storage.remotes.remove.used", { projects: removing.projects.map(project => pickLocalized(project, i18n.language)).join(", ") })}
							</NoticeWidget>
						)}
					</div>
				)}
			</PopupWidget>
		</main>
	);
}