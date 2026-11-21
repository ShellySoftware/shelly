import { JournalEntry, JournalKind, JournalPage } from "@/interfaces/journal.interface";
import { Localized } from "@/interfaces/localized.interface";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const PAGE_SIZE = 12;
const START = Date.now();

const OWNER: Localized = { en: "owner", ru: "владелец" }
const CORE: Localized = { en: "core", ru: "ядро" }
const FILES: Localized = { en: "Home storage", ru: "Домашнее хранение" }
const PHOTOS: Localized = { en: "Phone photos", ru: "Фото с телефона" }
const BOT: Localized = { en: "Telegram bot", ru: "Telegram-бот" }

const ROWS: [number, JournalKind, Localized, string, string, string | null][] = [
	[0.2, "security", OWNER, "Signed in from a new device", "Вход с нового устройства", "Shelly · Linux · 192.168.1.24"],
	[0.4, "action", OWNER, "Deployed version 0.3.1 of Home storage", "Выложена версия 0.3.1 проекта «Домашнее хранение»", "src/main.ts"],
	[1.1, "error", FILES, "The Cloud copy task failed", "Задача «Копия в облако» упала", "r2 archive: 403 Forbidden"],
	[1.3, "system", CORE, "Hourly restore point created", "Создана точка восстановления за час", "tank@auto"],
	[2.6, "action", OWNER, "Paired the Bluetooth device speaker", "Сопряжено Bluetooth-устройство speaker", "JBL Flip 6"],
	[3.9, "security", OWNER, "Wrong code on sign-in", "Неверный код при входе", "Firefox · Windows · 192.168.1.31"],
	[4.0, "security", OWNER, "Signed in", "Вход выполнен", "Firefox · Windows · 192.168.1.31"],
	[6.5, "error", BOT, "The project stopped answering and was restarted", "Проект перестал отвечать и был перезапущен", "telegram: 401 Unauthorized"],
	[9.0, "action", OWNER, "Made the path /apps/files/share/:token public", "Путь /apps/files/share/:token сделан публичным", null],
	[11.2, "system", CORE, "Disk health check finished", "Проверка здоровья дисков завершена", "sda: healthy · 34 °C"],
	[14.5, "action", OWNER, "Connected the external storage archive", "Подключено внешнее хранилище archive", "R2 · shelly-archive"],
	[20.0, "system", PHOTOS, "23 new photos copied from the phone", "Скопировано 23 новых фото с телефона", null],
	[26.4, "security", OWNER, "A session was ended", "Сессия завершена", "Shelly · Linux · 192.168.1.24"],
	[30.0, "action", OWNER, "Changed the settings of Home storage", "Изменены настройки проекта «Домашнее хранение»", "trashDays: 14 → 30"],
	[33.7, "error", CORE, "Disk temperature above normal", "Температура диска выше нормы", "sda: 51 °C"],
	[34.2, "system", CORE, "Disk temperature back to normal", "Температура диска вернулась в норму", "sda: 38 °C"],
	[41.0, "action", OWNER, "Connected the domain files.example.com", "Подключён домен files.example.com", "Home storage"],
	[48.5, "system", CORE, "Old restore points removed", "Удалены старые точки восстановления", "9 snapshots"],
	[52.0, "security", OWNER, "Recovery code used", "Использован резервный код", "9 codes left"],
	[60.3, "action", OWNER, "Started the project Phone photos", "Запущен проект «Фото с телефона»", null],
	[71.0, "system", CORE, "Pool check finished without errors", "Проверка пула завершена без ошибок", "2.58 TB"],
	[73.5, "error", PHOTOS, "The phone is not at home, the check was skipped", "Телефона нет дома, проверка пропущена", null],
	[80.0, "action", OWNER, "Granted Music the Bluetooth device speaker", "Проекту «Музыка» разрешено устройство speaker", null],
	[96.0, "system", CORE, "The server started", "Сервер запущен", "Shelly 0.1.0"],
	[96.1, "security", OWNER, "Signed in", "Вход выполнен", "Shelly · Linux · 192.168.1.10"],
	[110.0, "action", OWNER, "Emptied the trash of tank/files", "Очищена корзина тома tank/files", "17 files · 1.1 GB"]
];

const ENTRIES: JournalEntry[] = ROWS.map(([hoursAgo, kind, source, en, ru, details], index) => ({
	id: ROWS.length - index, at: START - hoursAgo * HOUR, kind, text: { en, ru }, source, details, isFailed: kind === "security" && en.startsWith("Wrong")
}));

export const journalMock = (kind: JournalKind | null, query: string, before: number | null): JournalPage => {
	const needle = query.trim().toLowerCase();
	const found = ENTRIES.filter(entry => (
		(!kind || entry.kind === kind) && (before === null || entry.id < before)
		&& (!needle || `${entry.text.en} ${entry.text.ru} ${entry.source.en} ${entry.source.ru} ${entry.details ?? ""}`.toLowerCase().includes(needle))
	));
	return { entries: found.slice(0, PAGE_SIZE), hasMore: found.length > PAGE_SIZE }
}