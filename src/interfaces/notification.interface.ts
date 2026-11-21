import { Localized } from "@/interfaces/localized.interface";

export type NotificationKind = "snapshot" | "disk" | "project" | "sign-in";

export interface ShellyNotification {
	id: string;
	kind: NotificationKind;
	title: Localized;
	text: Localized;
	at: number;
	isRead: boolean;
}