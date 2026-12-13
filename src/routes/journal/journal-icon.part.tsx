import clsx from "clsx";
import React from "react";
import {
	CategoryIcon, DangerIcon, DocumentIcon, FolderIcon, GlobeIcon, HomeIcon, LoginIcon, LogoutIcon, SendIcon, SettingIcon, ShieldDoneIcon, SwapIcon, UnlockIcon,
	UploadIcon
} from "@/assets/icons/iconly/bold";
import { BoxIcon, CloudIcon, DiskIcon, MonitorIcon, RestoreIcon } from "@/assets/icons/custom";
import journalStyles from "./journal.module.scss";
import { IconComponent } from "@/interfaces/base-widgets.interface";
import { JournalEntry, JournalKind } from "@/interfaces/journal.interface";

type Mark = "plus" | "minus" | "cross" | "check" | "pencil" | "up" | "down" | "redo";
type Tone = "success" | "warning" | "danger" | "neutral";

interface EventLook {
	icon: IconComponent;
	mark: Mark;
	tone: Tone;
}

const MARK_PATHS: Record<Mark, React.ReactNode> = {
	plus: <path d="M5 2V8M2 5H8" />,
	minus: <path d="M2 5H8" />,
	cross: <path d="M2.75 2.75L7.25 7.25M7.25 2.75L2.75 7.25" />,
	check: <path d="M2.25 5.25L4.15 7.15L7.75 3" />,
	pencil: <path d="M6.4 2.3L7.7 3.6L3.6 7.7L2 8L2.3 6.4Z" />,
	up: <path d="M5 8V2.25M2.6 4.6L5 2.2L7.4 4.6" />,
	down: <path d="M5 2V7.75M2.6 5.4L5 7.8L7.4 5.4" />,
	redo: (
		<>
			<path d="M7.75 2.5V4.75H5.5" />
			<path d="M7.6 4.6A3 3 0 1 0 7 7.4" />
		</>
	)
}

const look = (icon: IconComponent, mark: Mark, tone: Tone): EventLook => ({ icon, mark, tone });

const EVENTS: Record<string, EventLook> = {
	"server-started": look(HomeIcon, "up", "neutral"),
	"server-renamed": look(SettingIcon, "pencil", "warning"),
	"owner-set-up": look(ShieldDoneIcon, "plus", "success"),
	"signed-in": look(LoginIcon, "check", "success"),
	"sign-in-wrong-password": look(LoginIcon, "cross", "danger"),
	"sign-in-wrong-code": look(LoginIcon, "cross", "danger"),
	"recovery-code-used": look(UnlockIcon, "check", "warning"),
	"signed-out": look(LogoutIcon, "minus", "neutral"),
	"session-ended": look(LogoutIcon, "cross", "warning"),
	"other-sessions-ended": look(LogoutIcon, "cross", "warning"),
	"password-changed": look(UnlockIcon, "pencil", "warning"),
	"password-change-failed": look(UnlockIcon, "cross", "danger"),
	"recovery-codes-renewed": look(ShieldDoneIcon, "redo", "warning"),
	"backup-saved": look(DocumentIcon, "down", "success"),
	"backup-restored": look(DocumentIcon, "redo", "success"),
	"backup-uploaded": look(CloudIcon, "up", "success"),
	"backup-scheduled": look(CloudIcon, "plus", "success"),
	"backup-unscheduled": look(CloudIcon, "minus", "warning"),
	"backup-failed": look(CloudIcon, "cross", "danger"),
	"volumes-uploaded": look(CloudIcon, "up", "success"),
	"volumes-restored": look(CloudIcon, "down", "success"),
	"volumes-failed": look(CloudIcon, "cross", "danger"),
	"remote-connected": look(CloudIcon, "plus", "success"),
	"remote-disconnected": look(CloudIcon, "minus", "warning"),
	"device-added": look(MonitorIcon, "plus", "success"),
	"device-removed": look(MonitorIcon, "minus", "warning"),
	"tunnel-connected": look(SwapIcon, "check", "success"),
	"tunnel-disconnected": look(SwapIcon, "cross", "warning"),
	"project-created": look(BoxIcon, "plus", "success"),
	"project-deleted": look(BoxIcon, "cross", "danger"),
	"project-deployed": look(BoxIcon, "up", "success"),
	"project-started": look(BoxIcon, "check", "success"),
	"project-stopped": look(BoxIcon, "minus", "neutral"),
	"project-failed": look(BoxIcon, "cross", "danger"),
	"project-crashed": look(BoxIcon, "cross", "danger"),
	"project-domain-added": look(GlobeIcon, "plus", "success"),
	"project-domain-removed": look(GlobeIcon, "minus", "warning"),
	"project-site-opened": look(GlobeIcon, "up", "warning"),
	"project-site-closed": look(GlobeIcon, "down", "success"),
	"project-site-files-opened": look(FolderIcon, "up", "warning"),
	"project-site-files-closed": look(FolderIcon, "down", "success"),
	"snapshot-taken": look(RestoreIcon, "plus", "success"),
	"snapshot-restored": look(RestoreIcon, "redo", "warning"),
	"pool-created": look(DiskIcon, "plus", "success"),
	"pool-renamed": look(DiskIcon, "pencil", "warning"),
	"pool-scrub-started": look(DiskIcon, "redo", "neutral"),
	"disk-attached": look(DiskIcon, "plus", "success"),
	"disk-replaced": look(DiskIcon, "redo", "warning"),
	"file-shared": look(SendIcon, "up", "warning"),
	"file-shares-closed": look(SendIcon, "cross", "success"),
	"update-channel": look(UploadIcon, "redo", "neutral"),
	"update-started": look(UploadIcon, "up", "neutral"),
	"update-installed": look(UploadIcon, "check", "success"),
	"update-rolled-back": look(UploadIcon, "redo", "danger"),
	"update-failed": look(UploadIcon, "cross", "danger")
}

const KIND_LOOKS: Record<JournalKind, EventLook> = {
	security: look(ShieldDoneIcon, "check", "success"),
	action: look(SwapIcon, "pencil", "neutral"),
	error: look(DangerIcon, "cross", "danger"),
	system: look(CategoryIcon, "check", "neutral")
}

export const JournalIcon: React.FC<{ entry: JournalEntry }> = ({ entry }) => {
	const found = (entry.event ? EVENTS[entry.event] : undefined) ?? KIND_LOOKS[entry.kind];
	const tone = entry.isFailed ? "danger" : found.tone;
	const Icon = found.icon;

	return (
		<span
			aria-hidden
			className={journalStyles.icon}
		>
			<Icon size={16} />
			<span
				className={clsx(
					journalStyles.icon__mark,
					journalStyles[`icon__mark--${tone}`]
				)}
			>
				<svg
					width={8}
					height={8}
					viewBox="0 0 10 10"
					fill="none"
					stroke="currentColor"
					strokeWidth={1.8}
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					{MARK_PATHS[found.mark]}
				</svg>
			</span>
		</span>
	);
}

JournalIcon.displayName = "Journal.Icon";