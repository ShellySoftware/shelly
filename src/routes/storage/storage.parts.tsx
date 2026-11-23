import clsx from "clsx";
import React, { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { DangerIcon } from "@/assets/icons/iconly/bold";
import { CloudIcon, DiskIcon, PlusIcon, RestoreIcon } from "@/assets/icons/custom";
import storageStyles from "./storage.module.scss";
import { Disk as DiskData, Storage as StorageData, DiskHealth, Pool as PoolData, PoolState, RemoteProvider, RemoteStorage, RemoteStorageForm, Snapshot, Space as SpaceData } from "@/interfaces/storage.interface";
import {
	ButtonWidget, CardWidget, InputFloatingWidget, ListItemWidget, ListWidget, NoticeWidget, RevealWidget, SecretFieldWidget, SelectOptionWidget, SkeletonHeadingWidget, SkeletonRowsWidget,
	SkeletonWidget, StyledTextWidget, TagWidget, TooltipWidget
} from "@/widget";
import { formatBytes, formatPercent, formatRelative, pickLocalized } from "@/utils/format.util";

const POOL_TONES: Record<PoolState, "success" | "warning"> = { online: "success", degraded: "warning", faulted: "warning" }
const HEALTH_TONES: Record<DiskHealth, "success" | "warning" | "neutral"> = { healthy: "success", warning: "warning", failing: "warning", unknown: "neutral" }
const PROVIDERS: RemoteProvider[] = ["r2", "b2", "s3", "other"];

const Banner: React.FC<{ onAdd: () => void }> = ({ onAdd }) => {
	const { t } = useTranslation();

	return (
		<div className={storageStyles.banner}>
			<span
				aria-hidden
				className={storageStyles.banner__icon}
			>
				<DangerIcon size={20} />
			</span>
			<span className={storageStyles.banner__body}>
				<StyledTextWidget
					size="s14"
					weight="w600"
				>
					{t("storage.banner.title")}
				</StyledTextWidget>
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={storageStyles.banner__text}
				>
					{t("storage.banner.text")}
				</StyledTextWidget>
			</span>
			<ButtonWidget
				variant="primary"
				size="small"
				borderRadius="12px"
				icon={PlusIcon}
				text={t("storage.banner.add")}
				onClick={onAdd}
			/>
		</div>
	);
}

Banner.displayName = "Storage.Banner";

const Fact: React.FC<{ label: string; value: string; isWarning?: boolean }> = ({ label, value, isWarning = false }) => (
	<div className={storageStyles.fact}>
		<StyledTextWidget
			size="s12"
			weight="w400"
			className={storageStyles.fact__label}
		>
			{label}
		</StyledTextWidget>
		<StyledTextWidget
			size="s16"
			weight="w600"
			className={clsx(
				{
					[storageStyles["fact__value--warning"]]: isWarning
				}
			)}
		>
			{value}
		</StyledTextWidget>
	</div>
);

Fact.displayName = "Storage.Fact";

const Disk: React.FC<{ disk: DiskData; action?: React.ReactNode }> = ({ disk, action }) => {
	const { t, i18n } = useTranslation();
	const hours = disk.powerOnHours === null ? null : new Intl.NumberFormat(i18n.language).format(disk.powerOnHours);

	return (
		<div className={storageStyles.disk}>
			<span
				aria-hidden
				className={storageStyles.disk__icon}
			>
				<DiskIcon size={22} />
			</span>
			<span className={storageStyles.disk__body}>
				<span className={storageStyles.disk__title}>
					<StyledTextWidget
						size="s14"
						weight="w600"
					>
						{disk.model}
					</StyledTextWidget>
					{disk.state === "online" ? <TagWidget tone={HEALTH_TONES[disk.health]}>{t(`storage.disk.health.${disk.health}`)}</TagWidget> : (
						<TagWidget
							tone={disk.state === "offline" ? "neutral" : "warning"}
							hasDot
						>
							{t(`storage.disk.states.${disk.state}`, { percent: formatPercent((disk.resilverPercent ?? 0) / 100, i18n.language) })}
						</TagWidget>
					)}
				</span>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={storageStyles.disk__text}
				>
					{t("storage.disk.info", { device: disk.device, serial: disk.serial, size: formatBytes(disk.sizeBytes, i18n.language) })}
				</StyledTextWidget>
				<span className={storageStyles.smart}>
					<StyledTextWidget
						size="s12"
						weight="w400"
					>
						{t("storage.disk.temperature")} <b>{disk.temperatureCelsius === null ? "—" : `${disk.temperatureCelsius} °C`}</b>
					</StyledTextWidget>
					<StyledTextWidget
						size="s12"
						weight="w400"
					>
						{t("storage.disk.hours")} <b>{hours === null ? "—" : t("storage.disk.hours-value", { hours })}</b>
					</StyledTextWidget>
					<StyledTextWidget
						size="s12"
						weight="w400"
					>
						{t("storage.disk.reallocated")} <b>{disk.reallocatedSectors ?? "—"}</b>
					</StyledTextWidget>
				</span>
			</span>
			{action}
		</div>
	);
}

Disk.displayName = "Storage.Disk";

const Pool: React.FC<{
	data: StorageData;
	pool: PoolData;
	isScrubbing: boolean;
	onDetails: (disk: DiskData) => void;
	onReplace: (disk: DiskData) => void;
	onRename: () => void;
	onScrub: () => void;
}> = ({
	data, pool, isScrubbing, onDetails, onReplace, onRename, onScrub
}) => {
	const { t, i18n } = useTranslation();
	const { vdevs } = data;
	const disks = vdevs.flatMap(vdev => vdev.disks);
	const isGrouped = vdevs.length > 1 || vdevs[0]?.kind !== "single";
	const isBusy = disks.some(disk => disk.state === "resilvering" || disk.state === "replacing");
	const language = i18n.language;

	return (
		<CardWidget
			title={t("storage.pool.title", { pool: pool.name })}
			action={(
				<span className={storageStyles.disk__actions}>
					<TagWidget
						tone={POOL_TONES[pool.state]}
						hasDot
					>
						{t(`storage.pool.states.${pool.state}`)}
					</TagWidget>
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						text={t("storage.pool.scrub-start")}
						isLoading={isScrubbing}
						isDisabled={pool.scrubPercent !== null || isBusy}
						onClick={onScrub}
					/>
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						text={t("storage.rename.open")}
						onClick={onRename}
					/>
				</span>
			)}
		>
			<div className={storageStyles.facts}>
				<Fact
					label={t("storage.pool.used")}
					value={t("storage.pool.used-value", { used: formatBytes(pool.usedBytes, language), total: formatBytes(pool.totalBytes, language) })}
				/>
				<Fact
					label={t("storage.pool.protection")}
					value={pool.isMirrored ? t(`storage.vdev.protection.${vdevs[0].kind}`, { count: vdevs.length }) : t("storage.pool.none", { count: disks.length })}
					isWarning={!pool.isMirrored}
				/>
				<Fact
					label={t("storage.pool.scrub")}
					value={pool.scrubPercent !== null ? t("storage.pool.scrubbing", { percent: Math.floor(pool.scrubPercent) }) : pool.lastScrubAt === null ? t("storage.pool.never") : formatRelative(pool.lastScrubAt, language)}
				/>
			</div>
			<div className={storageStyles.disks}>
				{vdevs.map((vdev, index) => {
					const isDegraded = vdev.disks.some(disk => disk.state !== "online");
					return (
						<div
							key={vdev.id}
							className={storageStyles.vdev}
						>
							{isGrouped && (
								<div className={storageStyles.vdev__header}>
									<StyledTextWidget
										size="s12"
										weight="w500"
										className={storageStyles.vdev__title}
									>
										{t(`storage.vdev.kinds.${vdev.kind}`, { number: index + 1, count: vdevs.length })}
									</StyledTextWidget>
									{isDegraded && (
										<TagWidget
											tone="warning"
											isPlain
											hasDot
										>
											{t("storage.vdev.degraded")}
										</TagWidget>
									)}
								</div>
							)}
							{vdev.disks.map(disk => {
								const replace = (
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										text={t("storage.disk.replace")}
										isDisabled={isBusy && disk.state === "online"}
										onClick={() => onReplace(disk)}
									/>
								);
								return (
									<Disk
										key={disk.id}
										disk={disk}
										action={(
											<span className={storageStyles.disk__actions}>
												<ButtonWidget
													variant="secondary"
													size="small"
													borderRadius="12px"
													text={t("storage.disk.details")}
													onClick={() => onDetails(disk)}
												/>
												{disk.state === "resilvering" || disk.state === "replacing" ? null
													: isBusy && disk.state === "online" ? <TooltipWidget text={t("storage.disk.replace-busy")}>{replace}</TooltipWidget> : replace}
											</span>
										)}
									/>
								);
							})}
						</div>
					);
				})}
				{!pool.isMirrored && !isBusy && (
					<div className={clsx(
						storageStyles.disk,
						storageStyles["disk--empty"]
					)}>
						<span
							aria-hidden
							className={storageStyles.disk__icon}
						>
							<PlusIcon size={20} />
						</span>
						<span className={storageStyles.disk__body}>
							<StyledTextWidget
								size="s14"
								weight="w600"
							>
								{t("storage.disk.empty-title")}
							</StyledTextWidget>
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={storageStyles.disk__text}
							>
								{t("storage.disk.empty-text")}
							</StyledTextWidget>
						</span>
					</div>
				)}
			</div>
		</CardWidget>
	);
}

Pool.displayName = "Storage.Pool";

const Space: React.FC<{ space: SpaceData }> = ({ space }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;

	return (
		<CardWidget
			title={t("storage.plain.title")}
			className={storageStyles.remotes}
		>
			<div className={storageStyles.facts}>
				<Fact
					label={t("storage.pool.used")}
					value={t("storage.pool.used-value", { used: formatBytes(space.usedBytes, language), total: formatBytes(space.totalBytes, language) })}
				/>
				<Fact
					label={t("storage.plain.free")}
					value={formatBytes(Math.max(0, space.totalBytes - space.usedBytes), language)}
				/>
			</div>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={storageStyles.note}
			>
				{t("storage.plain.note")}
			</StyledTextWidget>
		</CardWidget>
	);
}

Space.displayName = "Storage.Space";

const Snapshots: React.FC<{ snapshots: Snapshot[]; isCreating: boolean; onCreate: () => void; onRestore: (snapshot: Snapshot) => void }> = ({
	snapshots, isCreating, onCreate, onRestore
}) => {
	const { t, i18n } = useTranslation();

	return (
		<CardWidget
			title={t("storage.snapshots.title")}
			action={(
				<ButtonWidget
					variant="primary"
					size="small"
					borderRadius="12px"
					icon={RestoreIcon}
					text={t("storage.snapshots.create")}
					isLoading={isCreating}
					onClick={onCreate}
				/>
			)}
		>
			<ListWidget>
				{snapshots.map(snapshot => (
					<ListItemWidget
						key={snapshot.name}
						icon={RestoreIcon}
						iconTone={snapshot.kind === "manual" ? "accent" : "dark"}
						title={snapshot.name}
						text={[
							t(`storage.snapshots.kinds.${snapshot.kind}`),
							snapshot.keepsDays === null ? t("storage.snapshots.forever") : t("storage.snapshots.keeps", { count: snapshot.keepsDays }),
							formatRelative(snapshot.createdAt, i18n.language)
						].join(" · ")}
						side={(
							<ButtonWidget
								variant="secondary"
								size="small"
								borderRadius="12px"
								text={t("storage.snapshots.restore")}
								onClick={() => onRestore(snapshot)}
							/>
						)}
					/>
				))}
			</ListWidget>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={storageStyles.note}
			>
				{t("storage.snapshots.note")}
			</StyledTextWidget>
		</CardWidget>
	);
}

Snapshots.displayName = "Storage.Snapshots";

const Remotes: React.FC<{ remotes: RemoteStorage[]; onConnect: () => void; onDisconnect: (remote: RemoteStorage) => void }> = ({
	remotes, onConnect, onDisconnect
}) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;

	return (
		<CardWidget
			title={t("storage.remotes.title")}
			className={storageStyles.remotes}
			action={(
				<ButtonWidget
					variant="secondary"
					size="small"
					borderRadius="12px"
					icon={PlusIcon}
					text={t("storage.remotes.connect")}
					onClick={onConnect}
				/>
			)}
		>
			{remotes.length > 0 ? (
				<ListWidget>
					{remotes.map(remote => (
						<ListItemWidget
							key={remote.id}
							icon={CloudIcon}
							iconTone="dark"
							title={remote.name}
							text={[
								t("storage.remotes.info", { provider: t(`storage.remotes.providers.${remote.provider}`), bucket: remote.bucket }),
								...(remote.usedBytes === null || remote.objects === null ? [t("storage.remotes.counting")] : [
									formatBytes(remote.usedBytes, language),
									t("storage.remotes.objects", { count: remote.objects, formatted: new Intl.NumberFormat(language).format(remote.objects) })
								]),
								remote.projects.length > 0
									? t("storage.remotes.used-by", { projects: remote.projects.map(project => pickLocalized(project, language)).join(", ") })
									: t("storage.remotes.unused")
							].join(" · ")}
							side={(
								<ButtonWidget
									variant="secondary"
									size="small"
									borderRadius="12px"
									text={t("storage.remotes.disconnect")}
									onClick={() => onDisconnect(remote)}
								/>
							)}
						/>
					))}
				</ListWidget>
			) : (
				<StyledTextWidget
					size="s14"
					weight="w400"
					className={storageStyles.popup__text}
				>
					{t("storage.remotes.empty")}
				</StyledTextWidget>
			)}
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={storageStyles.note}
			>
				{t("storage.remotes.note")}
			</StyledTextWidget>
		</CardWidget>
	);
}

Remotes.displayName = "Storage.Remotes";

const Skeleton: React.FC = () => (
	<>
		<SkeletonWidget
			height={68}
			rounded="12px"
		/>
		<div className={storageStyles.storage__grid}>
			<CardWidget>
				<SkeletonHeadingWidget action={150} />
				<div className={storageStyles.facts}>
					{[0, 1, 2].map(index => (
						<SkeletonWidget
							key={index}
							height={62}
							rounded="12px"
						/>
					))}
				</div>
				<SkeletonRowsWidget
					rows={2}
					icon={48}
					side={104}
					isBordered
				/>
			</CardWidget>
			<CardWidget>
				<SkeletonHeadingWidget
					width={90}
					action={150}
				/>
				<SkeletonRowsWidget
					rows={4}
					icon={34}
					side={120}
					gap={14}
				/>
			</CardWidget>
			<CardWidget className={storageStyles.remotes}>
				<SkeletonHeadingWidget
					width={170}
					action={130}
				/>
				<SkeletonRowsWidget
					rows={1}
					icon={34}
					side={104}
				/>
			</CardWidget>
		</div>
	</>
);

Skeleton.displayName = "Storage.Skeleton";

const RemoteForm: React.FC<{
	id: string;
	form: RemoteStorageForm;
	error: string | null;
	onChange: (form: RemoteStorageForm) => void;
	onSubmit: () => void;
}> = ({ id, form, error, onChange, onSubmit }) => {
	const { t } = useTranslation();
	const nameRef = useRef<HTMLInputElement>(null);
	const field = (name: keyof RemoteStorageForm, label: string, isSecret = false) => {
		const props = {
			name,
			placeholder: t(`storage.remotes.form.${label}`),
			value: form[name],
			onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange({ ...form, [name]: event.target.value })
		};
		return isSecret ? <SecretFieldWidget {...props} /> : (
			<InputFloatingWidget
				{...props}
				ref={name === "name" ? nameRef : undefined}
				type="text"
			/>
		);
	}

	useEffect(() => {
		nameRef.current?.focus();
	}, []);

	return (
		<form
			id={id}
			className={storageStyles.form}
			onSubmit={event => {
				event.preventDefault();
				onSubmit();
			}}
		>
			<div className={storageStyles.form__field}>
				{field("name", "name")}
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={storageStyles.form__hint}
				>
					{t("storage.remotes.form.hint", { name: form.name.trim().toLowerCase().replace(/\s+/g, "-") || "archive" })}
				</StyledTextWidget>
			</div>
			<SelectOptionWidget
				label={t("storage.remotes.form.provider")}
				options={PROVIDERS.map(value => ({ value, label: t(`storage.remotes.providers.${value}`) }))}
				value={form.provider}
				onChange={provider => onChange({ ...form, provider: provider as RemoteProvider, location: "" })}
			/>
			<div className={storageStyles.form__field}>
				{field("location", `location.${form.provider}`)}
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={storageStyles.form__hint}
				>
					{t(`storage.remotes.form.location-hint.${form.provider}`)}
				</StyledTextWidget>
			</div>
			{field("bucket", "bucket")}
			{field("accessKeyId", "access-key")}
			{field("secretAccessKey", "secret-key", true)}
			<RevealWidget isOpen={!!error}>
				<NoticeWidget>{error}</NoticeWidget>
			</RevealWidget>
		</form>
	);
}

RemoteForm.displayName = "Storage.RemoteForm";

export const Storage = { Banner, Fact, Disk, Pool, Space, Snapshots, Remotes, Skeleton, RemoteForm }