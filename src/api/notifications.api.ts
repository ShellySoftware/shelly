import { mocked } from "@/api/mock.api";
import { ShellyNotification } from "@/interfaces/notification.interface";
import { notificationsMock } from "@/mock/notifications.mock";

export const notificationsApi = {
	list: (): Promise<ShellyNotification[]> => mocked(() => notificationsMock()),
	readAll: (): Promise<void> => mocked(() => undefined)
}