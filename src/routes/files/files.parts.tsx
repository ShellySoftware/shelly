import clsx from "clsx";
import React, { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { DeleteIcon, FolderIcon, ImageIcon, PaperIcon } from "@/assets/icons/iconly/bold";
import { CheckIcon, DiskIcon } from "@/assets/icons/custom";
import filesStyles from "./files.module.scss";
import { CASTABLE } from "@/routes/devices/remote.part";
import { useLeavingList } from "@/hooks/leaving-list.use";
import { DropdownMenuHandle } from "@/interfaces/base-widgets.interface";
import { FileEntry, FileVolume, TrashEntry } from "@/interfaces/files.interface";
import { ButtonWidget, CardWidget, DropdownMenuWidget, RevealWidget, SkeletonWidget, StyledTextWidget } from "@/widget";
import { formatBytes, formatDays, formatRelative } from "@/utils/format.util";

const EntryIcon: React.FC<{ kind: "folder" | "file"; name: string; size: number }> = ({ kind, name, size }) => {
	if (kind === "folder") return <FolderIcon size={size} />;
	return /\.(jpe?g|png|heic|webp|gif)$/i.test(name) ? <ImageIcon size={size} /> : <PaperIcon size={size} />;
}

EntryIcon.displayName = "Files.EntryIcon";

const Places: React.FC<{ volumes: FileVolume[]; volume: string; isTrash: boolean; onOpen: (volume: string, isTrash: boolean) => void }> = ({
	volumes, volume, isTrash, onOpen
}) => {
	const { t, i18n } = useTranslation();

	return (
		<CardWidget className={filesStyles.places}>
			<nav
				aria-label={t("files.places")}
				className={filesStyles.places__items}
			>
				{volumes.map(item => (
					<button
						key={item.name}
						type="button"
						aria-current={item.name === volume && !isTrash}
						className={clsx(
							filesStyles.place,
							{
								[filesStyles["place--active"]]: item.name === volume && !isTrash
							}
						)}
						onClick={() => onOpen(item.name, false)}
					>
						<span
							aria-hidden
							className={filesStyles.place__icon}
						>
							<DiskIcon size={16} />
						</span>
						<span className={filesStyles.place__body}>
							<StyledTextWidget
								size="s14"
								weight="w500"
							>
								{item.name}
							</StyledTextWidget>
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={filesStyles.text}
							>
								{formatBytes(item.usedBytes, i18n.language)}
							</StyledTextWidget>
						</span>
					</button>
				))}
				<span className={filesStyles.places__divider} />
				<button
					type="button"
					aria-current={isTrash}
					className={clsx(
						filesStyles.place,
						{
							[filesStyles["place--active"]]: isTrash
						}
					)}
					onClick={() => onOpen(volume, true)}
				>
					<span
						aria-hidden
						className={filesStyles.place__icon}
					>
						<DeleteIcon size={16} />
					</span>
					<span className={filesStyles.place__body}>
						<StyledTextWidget
							size="s14"
							weight="w500"
						>
							{t("files.trash.title")}
						</StyledTextWidget>
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={filesStyles.text}
						>
							{volume}
						</StyledTextWidget>
					</span>
				</button>
			</nav>
		</CardWidget>
	);
}

Places.displayName = "Files.Places";

type DropProps = { onDragOver: (event: React.DragEvent) => void; onDragLeave: (event: React.DragEvent) => void; onDrop: (event: React.DragEvent) => void }
export type SelectMode = "single" | "toggle" | "range"
type DragProps = { draggable: boolean; onDragStart: (event: React.DragEvent) => void; onDragEnd: () => void }

const Breadcrumbs: React.FC<{
	volume: string;
	path: string;
	dropTarget: string | null;
	dropProps: (folder: string) => DropProps;
	onOpen: (path: string) => void;
}> = ({ volume, path, dropTarget, dropProps, onOpen }) => {
	const parts = path ? path.split("/") : [];

	return (
		<div className={filesStyles.breadcrumbs}>
			<button
				type="button"
				className={clsx(
					filesStyles.breadcrumbs__item,
					{
						[filesStyles["breadcrumbs__item--current"]]: parts.length === 0,
						[filesStyles["breadcrumbs__item--drop"]]: parts.length > 0 && dropTarget === ""
					}
				)}
				{...(parts.length > 0 ? dropProps("") : {})}
				onClick={() => onOpen("")}
			>
				{volume}
			</button>
			{parts.map((part, index) => (
				<React.Fragment key={parts.slice(0, index + 1).join("/")}>
					<span
						aria-hidden
						className={filesStyles.breadcrumbs__separator}
					>
						/
					</span>
					<button
						type="button"
						className={clsx(
							filesStyles.breadcrumbs__item,
							{
								[filesStyles["breadcrumbs__item--current"]]: index === parts.length - 1,
								[filesStyles["breadcrumbs__item--drop"]]: index < parts.length - 1 && dropTarget === parts.slice(0, index + 1).join("/")
							}
						)}
						{...(index < parts.length - 1 ? dropProps(parts.slice(0, index + 1).join("/")) : {})}
						onClick={() => onOpen(parts.slice(0, index + 1).join("/"))}
					>
						{part}
					</button>
				</React.Fragment>
			))}
		</div>
	);
}

Breadcrumbs.displayName = "Files.Breadcrumbs";

const List: React.FC<{
	entries: FileEntry[];
	dropTarget: string | null;
	dragProps: (entry: FileEntry) => DragProps;
	dropProps: (folder: string) => DropProps;
	selected: string[];
	onSelect: (entry: FileEntry, mode: SelectMode) => void;
	onOpen: (entry: FileEntry) => void;
	onDownload: (entries: FileEntry[]) => void;
	onShare: (entry: FileEntry) => void;
	onCast: (entry: FileEntry) => void;
	onRename: (entry: FileEntry) => void;
	onRemove: (entries: FileEntry[]) => void;
}> = ({ entries, dropTarget, dragProps, dropProps, selected, onSelect, onOpen, onDownload, onShare, onCast, onRename, onRemove }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
	const menuRef = useRef<DropdownMenuHandle>(null);
	const [target, setTarget] = useState<FileEntry | null>(null);

	const entryRows = useLeavingList(entries, entry => entry.path);
	const picked = entries.filter(entry => selected.includes(entry.path));
	const isBulk = !!target && picked.length > 1 && selected.includes(target.path);
	const pickedFiles = picked.filter(entry => entry.kind === "file");

	return (
		<div
			role="listbox"
			aria-label={t("files.list.label")}
			aria-multiselectable
			className={clsx(
				filesStyles.list,
				{
					[filesStyles["list--selecting"]]: selected.length > 0
				}
			)}
		>
			<div className={clsx(
				filesStyles.row,
				filesStyles["row--header"]
			)}>
				<span />
				<StyledTextWidget
					size="s12"
					weight="w500"
				>
					{t("files.list.name")}
				</StyledTextWidget>
				<StyledTextWidget
					size="s12"
					weight="w500"
				>
					{t("files.list.size")}
				</StyledTextWidget>
				<StyledTextWidget
					size="s12"
					weight="w500"
				>
					{t("files.list.modified")}
				</StyledTextWidget>
			</div>
			{entryRows.map(({ item: entry, key, isPresent, isNew }) => (
				<RevealWidget
					key={key}
					isOpen={isPresent}
					isAppearing={isNew}
				>
					<button
						type="button"
						role="option"
						aria-selected={selected.includes(entry.path)}
						className={clsx(
							filesStyles.row,
							{
								[filesStyles["row--selected"]]: selected.includes(entry.path),
								[filesStyles["row--drop"]]: entry.kind === "folder" && dropTarget === entry.path
							}
						)}
						{...dragProps(entry)}
						{...(entry.kind === "folder" ? dropProps(entry.path) : {})}
						onClick={event => onSelect(entry, event.shiftKey ? "range" : event.ctrlKey || event.metaKey ? "toggle" : "single")}
						onDoubleClick={() => onOpen(entry)}
						onKeyDown={event => {
							if (event.key === "Enter") onOpen(entry);
							if (event.key === " ") {
								event.preventDefault();
								onSelect(entry, "toggle");
							}
						}}
						onContextMenu={event => {
							event.preventDefault();
							if (!selected.includes(entry.path)) onSelect(entry, "single");
							flushSync(() => setTarget(entry));
							menuRef.current?.openAt(event.clientX, event.clientY);
						}}
					>
						<span
							aria-hidden
							className={clsx(
								filesStyles.row__icon,
								{
									[filesStyles["row__icon--folder"]]: entry.kind === "folder"
								}
							)}
						>
							<EntryIcon
								kind={entry.kind}
								name={entry.name}
								size={16}
							/>
							<span
								className={filesStyles.row__check}
								onClick={event => {
									event.stopPropagation();
									onSelect(entry, "toggle");
								}}
								onDoubleClick={event => event.stopPropagation()}
							>
								<CheckIcon size={12} />
							</span>
						</span>
						<StyledTextWidget
							size="s14"
							weight="w500"
							className={filesStyles.row__name}
						>
							{entry.name}
						</StyledTextWidget>
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={filesStyles.text}
						>
							{entry.items === null ? formatBytes(entry.sizeBytes, language) : t("files.list.items", { count: entry.items })}
						</StyledTextWidget>
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={filesStyles.text}
						>
							{formatRelative(entry.modifiedAt, language)}
						</StyledTextWidget>
					</button>
				</RevealWidget>
			))}
			<DropdownMenuWidget
				ref={menuRef}
				label={t("files.menu.label")}
				items={isBulk ? [
					...(pickedFiles.length > 0 ? [{ label: t("files.selection.download", { count: pickedFiles.length }), onClick: () => onDownload(pickedFiles) }] : []),
					{ divider: true as const },
					{ label: t("files.selection.remove", { count: picked.length }), isDanger: true, onClick: () => onRemove(picked) }
				] : target ? [
					{ label: t("files.actions.open"), onClick: () => onOpen(target) },
					...(target.kind === "file" ? [{ label: t("files.actions.download"), onClick: () => onDownload([target]) }] : []),
					{ label: t("files.actions.share"), onClick: () => onShare(target) },
					...(target.kind === "file" && CASTABLE.test(target.name) ? [{ label: t("files.actions.cast"), onClick: () => onCast(target) }] : []),
					{ label: t("files.actions.rename"), onClick: () => onRename(target) },
					{ divider: true as const },
					{ label: t("files.actions.remove"), isDanger: true, onClick: () => onRemove([target]) }
				] : []}
			/>
		</div>
	);
}

List.displayName = "Files.List";

const Trash: React.FC<{ items: TrashEntry[]; busy: number | null; onRestore: (item: TrashEntry) => void }> = ({ items, busy, onRestore }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;

	const itemRows = useLeavingList(items, item => String(item.id));

	return (
		<div className={filesStyles.list}>
			{itemRows.map(({ item: item, key, isPresent, isNew }) => (
				<RevealWidget
					key={key}
					isOpen={isPresent}
					isAppearing={isNew}
				>
					<div
						className={clsx(
							filesStyles.row,
							filesStyles["row--trash"]
						)}
					>
						<span
							aria-hidden
							className={clsx(
								filesStyles.row__icon,
								{
									[filesStyles["row__icon--folder"]]: item.kind === "folder"
								}
							)}
						>
							<EntryIcon
								kind={item.kind}
								name={item.path}
								size={16}
							/>
						</span>
						<span className={filesStyles.row__body}>
							<StyledTextWidget
								size="s14"
								weight="w500"
								className={filesStyles.row__name}
							>
								{item.path}
							</StyledTextWidget>
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={filesStyles.text}
							>
								{[
									formatBytes(item.sizeBytes, language),
									t("files.trash.deleted", { time: formatRelative(item.deletedAt, language) }),
									t("files.trash.expires", { time: formatDays(item.expiresAt - Date.now(), language) })
								].join(" · ")}
							</StyledTextWidget>
						</span>
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t("files.trash.restore")}
							isLoading={busy === item.id}
							isDisabled={busy !== null && busy !== item.id}
							onClick={() => onRestore(item)}
						/>
					</div>
				</RevealWidget>
			))}
		</div>
	);
}

Trash.displayName = "Files.Trash";

const SKELETON_NAMES = ["34%", "26%", "40%", "22%", "30%"];

const Rows: React.FC<{ isTrash?: boolean }> = ({ isTrash = false }) => (
	<div className={filesStyles.list}>
		{!isTrash && (
			<div className={clsx(
				filesStyles.row,
				filesStyles["row--header"]
			)}>
				<span />
				<span className={filesStyles.skeleton__cell}>
					<SkeletonWidget
						width={64}
						height={10}
					/>
				</span>
				<span className={filesStyles.skeleton__cell}>
					<SkeletonWidget
						width={48}
						height={10}
					/>
				</span>
				<span className={filesStyles.skeleton__cell}>
					<SkeletonWidget
						width={60}
						height={10}
					/>
				</span>
			</div>
		)}
		{SKELETON_NAMES.map((name, index) => (
			<div
				key={index}
				className={clsx(
					filesStyles.skeleton__row,
					{
						[filesStyles["skeleton__row--trash"]]: isTrash
					}
				)}
			>
				<SkeletonWidget
					width={28}
					height={28}
					rounded="12px"
				/>
				{isTrash ? (
					<>
						<span className={filesStyles.skeleton__body}>
							<SkeletonWidget
								width={name}
								height={12}
							/>
							<SkeletonWidget
								width="58%"
								height={10}
							/>
						</span>
						<SkeletonWidget
							width={110}
							height={32}
							rounded="12px"
						/>
					</>
				) : (
					<>
						<SkeletonWidget
							width={name}
							height={12}
						/>
						<SkeletonWidget
							width={index % 2 === 0 ? 64 : 48}
							height={10}
						/>
						<SkeletonWidget
							width={index % 2 === 0 ? 72 : 96}
							height={10}
						/>
					</>
				)}
			</div>
		))}
	</div>
);

Rows.displayName = "Files.Rows";

const SKELETON_PLACES = ["58%", "70%", "62%", "54%"];

const SkeletonPlace: React.FC<{ width: string }> = ({ width }) => (
	<span className={filesStyles.skeleton__place}>
		<SkeletonWidget
			width={28}
			height={28}
			rounded="12px"
		/>
		<span className={filesStyles.skeleton__body}>
			<SkeletonWidget
				width={width}
				height={12}
			/>
			<SkeletonWidget
				width="36%"
				height={10}
			/>
		</span>
	</span>
);

SkeletonPlace.displayName = "Files.SkeletonPlace";

const Skeleton: React.FC = () => (
	<div className={filesStyles.files__grid}>
		<CardWidget className={filesStyles.places}>
			<div className={filesStyles.places__items}>
				{SKELETON_PLACES.map((width, index) => (
					<SkeletonPlace
						key={index}
						width={width}
					/>
				))}
				<span className={filesStyles.places__divider} />
				<SkeletonPlace width="50%" />
			</div>
		</CardWidget>
		<CardWidget>
			<div className={filesStyles.toolbar}>
				<SkeletonWidget
					width={90}
					height={14}
					className={filesStyles.toolbar__title}
				/>
				<SkeletonWidget
					width={200}
					height={36}
					rounded="12px"
				/>
				<SkeletonWidget
					width={104}
					height={36}
					rounded="12px"
				/>
				<SkeletonWidget
					width={106}
					height={36}
					rounded="12px"
				/>
			</div>
			<Rows />
		</CardWidget>
	</div>
);

Skeleton.displayName = "Files.Skeleton";

export const Files = { EntryIcon, Places, Breadcrumbs, List, Trash, Rows, Skeleton }