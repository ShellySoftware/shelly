import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { ShellyNotification } from "@/interfaces/notification.interface";

const previewNotifications = (): ShellyNotification[] => [
	{
		id: "2",
		kind: "sign-in",
		title: { en: "New sign-in", ru: "Новый вход" },
		text: { en: "iPhone · 203.0.113.42", ru: "iPhone · 203.0.113.42" },
		at: Date.now() - 3 * 60 * 1000,
		isRead: false,
		journalId: 24
	}
];

export const notificationsApi = {
	list: (): Promise<ShellyNotification[]> => previewOr(() => request<ShellyNotification[]>("GET", "/notifications"), previewNotifications),
	readAll: (): Promise<void> => previewOr(() => request<void>("POST", "/notifications/read-all"), () => undefined)
}