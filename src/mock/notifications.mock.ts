import { ShellyNotification } from "@/interfaces/notification.interface";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const notificationsMock = (now = Date.now()): ShellyNotification[] => [
	{ id: "disk-temperature", kind: "disk", title: { en: "Disk sda is warm", ru: "Диск sda нагрелся" }, text: { en: "52 °C for the last 20 minutes", ru: "52 °C последние 20 минут" }, at: now - 8 * MINUTE, isRead: false },
	{ id: "sign-in", kind: "sign-in", title: { en: "New sign-in", ru: "Новый вход" }, text: { en: "Shelly · laptop", ru: "Shelly · laptop" }, at: now - 2 * HOUR, isRead: false },
	{ id: "music-stopped", kind: "project", title: { en: "Music stopped", ru: "Музыка остановлена" }, text: { en: "Stopped by hand", ru: "Остановлен вручную" }, at: now - 6 * HOUR, isRead: true },
	{ id: "scrub", kind: "snapshot", title: { en: "Pool check finished", ru: "Проверка пула закончена" }, text: { en: "tank · no errors", ru: "tank · без ошибок" }, at: now - 3 * DAY, isRead: true }
];