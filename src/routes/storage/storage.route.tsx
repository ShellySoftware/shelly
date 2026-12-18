import clsx from "clsx";
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import storageStyles from "./storage.module.scss";
import { useCachedState } from "@/hooks/cached-state.use";
import { useRealtimeEvent } from "@/hooks/realtime/realtime-event.use";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { useRevealOnce } from "@/hooks/reveal.use";
import { storageApi } from "@/api/storage.api";
import { Disk, PoolForm, Storage as StorageData, RemoteStorage, RemoteStorageForm, Snapshot, StorageVolume } from "@/interfaces/storage.interface";
import { defaultLayout, layoutsFor, Storage } from "@/routes/storage/storage.parts";
import { ButtonWidget, InputFloatingWidget, NoticeWidget, PopupWidget, RevealWidget, SkeletonRevealWidget, SkeletonWidget, StyledTextWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { formatBytes, formatRelative, pickLocalized } from "@/utils/format.util";

const GIGABYTE = 1000 ** 3;

const EMPTY_REMOTE: RemoteStorageForm = { name: "", provider: "r2", location: "", bucket: "", accessKeyId: "", secretAccessKey: "" }

export const StorageRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const [data, setData] = useCachedState<StorageData>("storage");
	const [quotaFor, setQuotaFor] = useState<StorageVolume | null>(null);
	const [quotaText, setQuotaText] = useState("");
	const [quotaError, setQuotaError] = useState<string | null>(null);
	const [isSavingQuota, setIsSavingQuota] = useState(false);
	const [details, setDetails] = useState<Disk | null>(null);
	const [isAdding, setIsAdding] = useState(false);
	const [addWith, setAddWith] = useState<string | null>(null);
	const [isAttaching, setIsAttaching] = useState(false);
	const [replacing, setReplacing] = useState<Disk | null>(null);
	const [replaceWith, setReplaceWith] = useState<string | null>(null);
	const [isReplacing, setIsReplacing] = useState(false);
	const [poolName, setPoolName] = useState<string | null>(null);
	const [isRenaming, setIsRenaming] = useState(false);
	const [actionError, setActionError] = useState<string | null>(null);
	const [isScrubbing, setIsScrubbing] = useState(false);
	const [poolForm, setPoolForm] = useState<PoolForm | null>(null);
	const [isCreatingPool, setIsCreatingPool] = useState(false);
	const enteredName = poolName?.trim() ?? "";
	const nameProblem = !enteredName ? null
		: !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(enteredName) ? "invalid"
			: /^(mirror|raidz|draid|spare|log)/i.test(enteredName) || /^c[0-9]/i.test(enteredName) ? "reserved" : null;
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
	useRealtimeEvent("storage:updated", () => void load().catch(() => undefined));
	const isRevealed = useRevealOnce("section", "storage", !!data);

	useEffect(() => {
		setActionError(null);
	}, [poolName === null, replacing, restoring, isAdding, poolForm === null]);

	const takenPools = data?.mode === "plain" ? [...new Set(data.volumes.map(volume => volume.name.split("/")[0]))] : [];

	const openPoolForm = () => {
		const disks = (data?.freeDisks ?? []).slice(0, 2).map(disk => disk.id);
		const taken = new Set(takenPools);
		const name = ["tank", "pool", "data", "storage"].find(item => !taken.has(item)) ?? `tank${taken.size + 1}`;
		setPoolForm({ name, layout: defaultLayout(disks.length), disks });
	}

	const createPool = async () => {
		if (!poolForm || !poolForm.name || takenPools.includes(poolForm.name) || !layoutsFor(poolForm.disks.length).includes(poolForm.layout)) return;
		setIsCreatingPool(true);
		try {
			await storageApi.createPool(poolForm);
			await load();
			setPoolForm(null);
		} catch (caught) {
			setActionError(errorMessage(caught));
		} finally {
			setIsCreatingPool(false);
		}
	}

	const singleDisk = data?.vdevs.find(vdev => vdev.kind === "single")?.disks[0] ?? null;

	const openAdding = () => {
		setAddWith(data?.freeDisks.find(item => item.sizeBytes >= (singleDisk?.sizeBytes ?? 0))?.id ?? null);
		setIsAdding(true);
	}

	const attachDisk = async () => {
		if (!addWith) return;
		setIsAttaching(true);
		try {
			await storageApi.attachDisk(addWith);
			await load();
			setIsAdding(false);
		} catch (caught) {
			setActionError(errorMessage(caught));
		} finally {
			setIsAttaching(false);
		}
	}

	const scrub = async () => {
		setIsScrubbing(true);
		try {
			await storageApi.scrub();
			setData(current => current && { ...current, pool: current.pool && { ...current.pool, scrubPercent: 0 } });
		} finally {
			setIsScrubbing(false);
		}
	}

	const openQuota = (volume: StorageVolume) => {
		setQuotaFor(volume);
		setQuotaError(null);
		setQuotaText(volume.quotaBytes === null ? "" : String(Math.round(volume.quotaBytes / GIGABYTE)));
	}

	const saveQuota = async (quotaBytes: number | null) => {
		if (!quotaFor) return;
		setIsSavingQuota(true);
		setQuotaError(null);
		try {
			const saved = await storageApi.setQuota(quotaFor.name, quotaBytes);
			setData(current => current && { ...current, volumes: current.volumes.map(item => (item.name === saved.name ? saved : item)) });
			setQuotaFor(null);
		} catch (caught) {
			setQuotaError(errorMessage(caught));
		} finally {
			setIsSavingQuota(false);
		}
	}

	const quotaGigabytes = Number(quotaText);
	const isQuotaValid = /^\d+$/.test(quotaText.trim()) && quotaGigabytes >= 1;

	const createSnapshot = async () => {
		setIsCreating(true);
		try {
			const snapshot = await storageApi.snapshot();
			setData(current => current && { ...current, snapshots: [snapshot, ...current.snapshots] });
		} finally {
			setIsCreating(false);
		}
	}

	const renamePool = async () => {
		if (!data?.pool || !enteredName || nameProblem || enteredName === data.pool.name || isRenaming) return;
		setIsRenaming(true);
		try {
			const renamed = await storageApi.renamePool(enteredName);
			setData(current => current && {
				...current,
				pool: current.pool && { ...current.pool, name: renamed },
				snapshots: current.snapshots.map(snapshot => ({ ...snapshot, name: `${renamed}${snapshot.name.slice(snapshot.name.indexOf("@"))}` }))
			});
			setPoolName(null);
		} catch (caught) {
			setActionError(errorMessage(caught));
		} finally {
			setIsRenaming(false);
		}
	}

	const replaceDisk = async () => {
		const next = data?.freeDisks.find(item => item.id === replaceWith);
		if (!data || !replacing || !next) return;
		setIsReplacing(true);
		try {
			await storageApi.replaceDisk(replacing.id, next.id);
			setData(current => current && {
				...current,
				freeDisks: current.freeDisks.filter(item => item.id !== next.id),
				vdevs: current.vdevs.map(vdev => (vdev.disks.some(item => item.id === replacing.id) ? {
					...vdev,
					disks: vdev.disks.flatMap(item => (item.id === replacing.id
						? [...(item.state === "online" ? [{ ...item, state: "replacing" as const }] : []), { ...next, state: "resilvering" as const, resilverPercent: 0 }]
						: [item]))
				} : vdev))
			});
			setReplacing(null);
		} catch (caught) {
			setActionError(errorMessage(caught));
		} finally {
			setIsReplacing(false);
		}
	}

	const rollback = async (snapshot: Snapshot) => {
		setIsRollingBack(true);
		try {
			await storageApi.rollback(snapshot.name);
			setData(current => current && { ...current, snapshots: current.snapshots.filter(item => item.createdAt <= snapshot.createdAt) });
			setRestoring(null);
		} catch (caught) {
			setActionError(errorMessage(caught));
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
				<p>
					{!data && status !== "error" ? (
						<SkeletonWidget
							width={340}
							height={14}
							className={storageStyles["storage__subtitle-skeleton"]}
						/>
					) : data?.mode !== "plain" && data?.pool ? (
						t("storage.subtitle", { pool: data.pool.name })
					) : (
						t("storage.plain.subtitle")
					)}
				</p>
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
					{t("storage.failed")}
				</NoticeWidget>
			</RevealWidget>
			<SkeletonRevealWidget
				ready={isRevealed && !!data}
				skeleton={status === "error" ? null : <Storage.Skeleton />}
			>
				{data && (
					<>
						<RevealWidget isOpen={!!data.pool && !data.pool.isMirrored}>
							<Storage.Banner onAdd={openAdding} />
						</RevealWidget>
						<div className={storageStyles.storage__grid}>
							{data.pool ? (
								<Storage.Pool
									data={data}
									pool={data.pool}
									isScrubbing={isScrubbing}
									onDetails={setDetails}
									onScrub={() => void scrub().catch(() => undefined)}
									onRename={() => setPoolName(data.pool?.name ?? "")}
									onReplace={disk => {
										setReplaceWith(data.freeDisks.find(item => item.sizeBytes >= disk.sizeBytes)?.id ?? null);
										setReplacing(disk);
									}}
								/>
							) : <Storage.Space
								space={data.space}
								canCreatePool={data.canCreatePool}
								onCreate={openPoolForm}
							/>}
							{data.volumes.length > 0 && (
								<Storage.Volumes
									volumes={data.volumes}
									isPlain={data.mode === "plain"}
									onQuota={openQuota}
								/>
							)}
							{data.mode === "zfs" && (
								<Storage.Snapshots
									snapshots={data.snapshots}
									isCreating={isCreating}
									onCreate={() => void createSnapshot().catch(() => undefined)}
									onRestore={setRestoring}
								/>
							)}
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
			</SkeletonRevealWidget>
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
									className={clsx(
										storageStyles.attribute,
										{
											[storageStyles["attribute--bad"]]: attribute.isBad
										}
									)}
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
				isOpen={!!poolForm}
				title={t("storage.create.title")}
				subtitle={t("storage.create.subtitle")}
				closeLabel={t("storage.close")}
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("storage.cancel")}
							onClick={() => setPoolForm(null)}
						/>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							type="submit"
							form="storage-create-form"
							text={t("storage.create.submit")}
							isLoading={isCreatingPool}
							isDisabled={!poolForm?.name || !poolForm || takenPools.includes(poolForm.name) || !layoutsFor(poolForm.disks.length).includes(poolForm.layout)}
						/>
					</>
				)}
				onClose={() => setPoolForm(null)}
			>
				{poolForm && data && (
					<Storage.PoolCreate
						disks={data.freeDisks}
						form={poolForm}
						taken={takenPools}
						error={actionError}
						onChange={setPoolForm}
						onSubmit={() => void createPool().catch(() => undefined)}
					/>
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
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							text={t("storage.add.mirror")}
							isLoading={isAttaching}
							isDisabled={!addWith}
							onClick={() => void attachDisk().catch(() => undefined)}
						/>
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
							{data.freeDisks.map(disk => {
								const isTooSmall = disk.sizeBytes < (singleDisk?.sizeBytes ?? 0);
								return (
									<button
										key={disk.id}
										type="button"
										aria-pressed={addWith === disk.id}
										disabled={isTooSmall}
										className={clsx(
											storageStyles.choice,
											{
												[storageStyles["choice--selected"]]: addWith === disk.id
											}
										)}
										onClick={() => setAddWith(disk.id)}
									>
										<StyledTextWidget
											size="s14"
											weight="w600"
										>
											{disk.model}
										</StyledTextWidget>
										<StyledTextWidget
											size="s12"
											weight="w400"
											className={storageStyles.popup__text}
										>
											{isTooSmall ? t("storage.replace.too-small") : t("storage.disk.info", { device: disk.device, serial: disk.serial, size: formatBytes(disk.sizeBytes, i18n.language) })}
										</StyledTextWidget>
									</button>
								);
							})}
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
					<RevealWidget isOpen={!!actionError}>
						<NoticeWidget>{actionError}</NoticeWidget>
					</RevealWidget>
				</div>
			</PopupWidget>
			<PopupWidget
				isOpen={poolName !== null}
				title={t("storage.rename.title")}
				subtitle={data?.pool ? t("storage.rename.subtitle", { pool: data.pool.name }) : undefined}
				closeLabel={t("storage.close")}
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("storage.cancel")}
							onClick={() => setPoolName(null)}
						/>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							type="submit"
							form="storage-pool-form"
							text={t("storage.rename.submit")}
							isLoading={isRenaming}
							isDisabled={!enteredName || !!nameProblem || enteredName === data?.pool?.name}
						/>
					</>
				)}
				onClose={() => setPoolName(null)}
			>
				{poolName !== null && data?.pool && (
					<form
						id="storage-pool-form"
						className={storageStyles.form}
						onSubmit={event => {
							event.preventDefault();
							void renamePool().catch(() => undefined);
						}}
					>
						<div className={storageStyles.form__field}>
							<InputFloatingWidget
								ref={element => element?.focus()}
								type="text"
								name="pool"
								maxLength={32}
								placeholder={t("storage.rename.name")}
								value={poolName}
								isError={!!nameProblem}
								errorMessage={nameProblem ? t(`storage.rename.errors.${nameProblem}`) : undefined}
								onChange={event => setPoolName(event.target.value)}
							/>
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={storageStyles.form__hint}
							>
								{t("storage.rename.hint", { old: data.pool.name, name: enteredName && !nameProblem ? enteredName : data.pool.name })}
							</StyledTextWidget>
						</div>
						<NoticeWidget tone="warning">{t("storage.rename.warning")}</NoticeWidget>
						<RevealWidget isOpen={!!actionError}>
							<NoticeWidget>{actionError}</NoticeWidget>
						</RevealWidget>
					</form>
				)}
			</PopupWidget>
			<PopupWidget
				isOpen={!!replacing}
				title={t("storage.replace.title")}
				subtitle={replacing ? t("storage.replace.subtitle", { model: replacing.model, device: replacing.device }) : undefined}
				closeLabel={t("storage.close")}
				footer={(
					<>
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("storage.cancel")}
							onClick={() => setReplacing(null)}
						/>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							text={t("storage.replace.submit")}
							isLoading={isReplacing}
							isDisabled={!replaceWith}
							onClick={() => void replaceDisk().catch(() => undefined)}
						/>
					</>
				)}
				onClose={() => setReplacing(null)}
			>
				{replacing && data && (
					<div className={storageStyles.popup__body}>
						<ol className={storageStyles.steps}>
							<li>{t("storage.replace.steps.connect")}</li>
							<li>{t(replacing.state === "online" ? "storage.replace.steps.copy" : "storage.replace.steps.rebuild")}</li>
							<li>{t(replacing.state === "online" ? "storage.replace.steps.remove" : "storage.replace.steps.remove-now")}</li>
						</ol>
						{data.freeDisks.length > 0 ? (
							<>
								<StyledTextWidget
									size="s14"
									weight="w500"
								>
									{t("storage.replace.choose")}
								</StyledTextWidget>
								{data.freeDisks.map(disk => {
									const isTooSmall = disk.sizeBytes < replacing.sizeBytes;
									return (
										<button
											key={disk.id}
											type="button"
											aria-pressed={replaceWith === disk.id}
											disabled={isTooSmall}
											className={clsx(
												storageStyles.choice,
												{
													[storageStyles["choice--selected"]]: replaceWith === disk.id
												}
											)}
											onClick={() => setReplaceWith(disk.id)}
										>
											<StyledTextWidget
												size="s14"
												weight="w600"
											>
												{disk.model}
											</StyledTextWidget>
											<StyledTextWidget
												size="s12"
												weight="w400"
												className={storageStyles.popup__text}
											>
												{isTooSmall ? t("storage.replace.too-small") : t("storage.disk.info", { device: disk.device, serial: disk.serial, size: formatBytes(disk.sizeBytes, i18n.language) })}
											</StyledTextWidget>
										</button>
									);
								})}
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
						<RevealWidget isOpen={!!actionError}>
							<NoticeWidget>{actionError}</NoticeWidget>
						</RevealWidget>
					</div>
				)}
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
					<div className={storageStyles.popup__body}>
						<StyledTextWidget
							size="s14"
							weight="w400"
							className={storageStyles.popup__text}
						>
							{t("storage.rollback.text", { pool: data.pool?.name ?? "", time: formatRelative(restoring.createdAt, i18n.language) })}
						</StyledTextWidget>
						<RevealWidget isOpen={!!actionError}>
							<NoticeWidget>{actionError}</NoticeWidget>
						</RevealWidget>
					</div>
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
			<PopupWidget
				isOpen={!!quotaFor}
				title={t("storage.volumes.limit-title")}
				subtitle={quotaFor?.name}
				closeLabel={t("storage.close")}
				footer={(
					<>
						{quotaFor?.quotaBytes !== null && (
							<ButtonWidget
								variant="secondary"
								borderRadius="12px"
								text={t("storage.volumes.remove-limit")}
								isDisabled={isSavingQuota}
								onClick={() => void saveQuota(null)}
							/>
						)}
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							text={t("storage.volumes.save-limit")}
							isLoading={isSavingQuota}
							isDisabled={!isQuotaValid}
							onClick={() => void saveQuota(quotaGigabytes * GIGABYTE)}
						/>
					</>
				)}
				onClose={() => setQuotaFor(null)}
			>
				<div className={storageStyles.form}>
					<StyledTextWidget
						size="s14"
						weight="w400"
						className={storageStyles.note}
					>
						{quotaFor ? t("storage.volumes.limit-text", { used: formatBytes(quotaFor.usedBytes, i18n.language) }) : ""}
					</StyledTextWidget>
					<InputFloatingWidget
						type="number"
						name="volume-quota"
						inputMode="numeric"
						placeholder={t("storage.volumes.limit-gb")}
						value={quotaText}
						onChange={event => setQuotaText(event.target.value)}
					/>
					{quotaError && <NoticeWidget tone="danger">{quotaError}</NoticeWidget>}
				</div>
			</PopupWidget>
		</main>
	);
}