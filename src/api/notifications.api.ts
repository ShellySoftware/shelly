import { request } from "@/api/http.api";
import { ShellyNotification } from "@/interfaces/notification.interface";

export const notificationsApi = {
	list: (): Promise<ShellyNotification[]> => request<ShellyNotification[]>("GET", "/notifications"),
	readAll: (): Promise<void> => request<void>("POST", "/notifications/read-all")
}