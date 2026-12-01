import { Localized } from "@/interfaces/localized.interface";

export type NotificationKind = "snapshot" | "disk" | "project" | "sign-in" | "update";

export interface ShellyNotification {
	id: string;
	kind: NotificationKind;
	title: Localized;
	text: Localized;
	at: number;
	isRead: boolean;
	journalId?: number | null;
}