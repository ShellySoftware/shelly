import clsx from "clsx";
import React, { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { DeleteIcon, FolderIcon, ImageIcon, PaperIcon } from "@/assets/icons/iconly/bold";
import { DiskIcon } from "@/assets/icons/custom";
import filesStyles from "./files.module.scss";
import { useLeavingList } from "@/hooks/leaving-list.use";
import { DropdownMenuHandle } from "@/interfaces/base-widgets.interface";
import { FileEntry, FileVolume, TrashEntry } from "@/interfaces/files.interface";
import { ButtonWidget, CardWidget, DropdownMenuWidget, RevealWidget, SkeletonHeadingWidget, SkeletonRowsWidget, StyledTextWidget } from "@/widget";
import { previewKind } from "@/utils/file-preview.util";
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

const Breadcrumbs: React.FC<{ volume: string; path: string; onOpen: (path: string) => void }> = ({ volume, path, onOpen }) => {
	const parts = path ? path.split("/") : [];

	return (
		<div className={filesStyles.breadcrumbs}>
			<button
				type="button"
				className={clsx(
					filesStyles.breadcrumbs__item,
					{
						[filesStyles["breadcrumbs__item--current"]]: parts.length === 0
					}
				)}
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
								[filesStyles["breadcrumbs__item--current"]]: index === parts.length - 1
							}
						)}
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
	selected: string | null;
	onSelect: (path: string | null) => void;
	onOpen: (entry: FileEntry) => void;
	onDownload: (entry: FileEntry) => void;
	onShare: (entry: FileEntry) => void;
	onRename: (entry: FileEntry) => void;
	onRemove: (entry: FileEntry) => void;
}> = ({ entries, selected, onSelect, onOpen, onDownload, onShare, onRename, onRemove }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
	const menuRef = useRef<DropdownMenuHandle>(null);
	const [target, setTarget] = useState<FileEntry | null>(null);

	const entryRows = useLeavingList(entries, entry => entry.path);

	return (
		<div
			role="listbox"
			aria-label={t("files.list.label")}
			className={filesStyles.list}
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
						aria-selected={entry.path === selected}
						className={clsx(
							filesStyles.row,
							{
								[filesStyles["row--selected"]]: entry.path === selected
							}
						)}
						onClick={() => onSelect(entry.path)}
						onDoubleClick={() => (entry.kind === "folder" || previewKind(entry.name)) && onOpen(entry)}
						onKeyDown={event => {
							if (event.key === "Enter" && (entry.kind === "folder" || previewKind(entry.name))) onOpen(entry);
						}}
						onContextMenu={event => {
							event.preventDefault();
							onSelect(entry.path);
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
				items={target ? [
					...(target.kind === "folder" || previewKind(target.name) ? [{ label: t("files.actions.open"), onClick: () => onOpen(target) }] : []),
					...(target.kind === "file" ? [{ label: t("files.actions.download"), onClick: () => onDownload(target) }] : []),
					{ label: t("files.actions.share"), onClick: () => onShare(target) },
					{ label: t("files.actions.rename"), onClick: () => onRename(target) },
					{ divider: true as const },
					{ label: t("files.actions.remove"), isDanger: true, onClick: () => onRemove(target) }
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

const Rows: React.FC = () => (
	<SkeletonRowsWidget
		rows={6}
		icon={28}
		lines={1}
		side={150}
		gap={16}
	/>
);

Rows.displayName = "Files.Rows";

const Skeleton: React.FC = () => (
	<div className={filesStyles.files__grid}>
		<CardWidget>
			<SkeletonRowsWidget
				rows={5}
				icon={28}
				gap={16}
			/>
		</CardWidget>
		<CardWidget>
			<SkeletonHeadingWidget
				width={180}
				action={300}
			/>
			<Rows />
		</CardWidget>
	</div>
);

Skeleton.displayName = "Files.Skeleton";

export const Files = { EntryIcon, Places, Breadcrumbs, List, Trash, Rows, Skeleton }