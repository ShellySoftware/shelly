import { JournalContext, JournalEntry, JournalPage, JournalQuery } from "@/interfaces/journal.interface";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const closedShares = new Set<number>();
const endedSessions = new Set<string>();

const SIGN_IN = { en: "Sign-in", ru: "Вход" }
const PROJECTS = { en: "Projects", ru: "Проекты" }
const FILES = { en: "Files", ru: "Файлы" }

const entry = (id: number, at: number, kind: JournalEntry["kind"], event: string, text: [string, string], source: { en: string; ru: string }, details: string | null, context: JournalContext | null, isFailed = false): JournalEntry => ({
	id, at, kind, event, text: { en: text[0], ru: text[1] }, source, details, context, share: null, isSessionActive: null, isFailed
});

const entries = (now: number): JournalEntry[] => {
	const shareUntil = now + 6 * DAY + 3 * HOUR;
	const list: JournalEntry[] = [
		{
			...entry(24, now - 3 * MINUTE, "security", "signed-in", ["Signed in", "Вход выполнен"], SIGN_IN, "iPhone · 203.0.113.42", { device: "iPhone", ip: "203.0.113.42", session: "s-iphone", alerts: ["new-ip", "new-device"] }),
			isSessionActive: true
		},
		entry(23, now - 9 * MINUTE, "security", "sign-in-wrong-password", ["Wrong password on sign-in", "Неверный пароль при входе"], SIGN_IN, "Unknown · 198.51.100.7", { device: "Unknown", ip: "198.51.100.7", count: 4, alerts: ["many-failures"] }, true),
		entry(22, now - 10 * MINUTE, "security", "sign-in-wrong-password", ["Wrong password on sign-in", "Неверный пароль при входе"], SIGN_IN, "Unknown · 198.51.100.7", { device: "Unknown", ip: "198.51.100.7", count: 3, alerts: ["many-failures"] }, true),
		entry(21, now - 11 * MINUTE, "security", "sign-in-wrong-password", ["Wrong password on sign-in", "Неверный пароль при входе"], SIGN_IN, "Unknown · 198.51.100.7", { device: "Unknown", ip: "198.51.100.7", count: 2 }, true),
		entry(20, now - 12 * MINUTE, "security", "sign-in-wrong-password", ["Wrong password on sign-in", "Неверный пароль при входе"], SIGN_IN, "Unknown · 198.51.100.7", { device: "Unknown", ip: "198.51.100.7", count: 1 }, true),
		{
			...entry(19, now - 25 * MINUTE, "security", "file-shared", ["A public link to a file or folder was created", "Создана публичная ссылка на файл или папку"], FILES, "tank/files/Documents/contract.pdf", { volume: "tank/files", path: "Documents/contract.pdf", share: 3, until: shareUntil }),
			share: closedShares.has(3)
				? { status: "closed", url: null, until: shareUntil, opens: 0, lastOpenedAt: null }
				: { status: "active", url: "https://home.shelly.local/api/share/Qm9oZGFuU2hhcmVkTGlua0V4YW1wbGU/", until: shareUntil, opens: 3, lastOpenedAt: now - 7 * MINUTE }
		},
		entry(18, now - 40 * MINUTE, "action", "project-deployed", ["Project deployed", "Проект выпущен"], PROJECTS, "cinema 0.1.14", { project: "cinema", from: "0.1.13", to: "0.1.14", files: 6 }),
		entry(17, now - 55 * MINUTE, "error", "project-failed", ["The project did not start", "Проект не запустился"], PROJECTS, "weather", {
			project: "weather",
			message: "Error: SHELLY_API_KEY is not set",
			log: [
				"Shelly SDK 0.4.2 · project weather",
				"Loading settings…",
				"Connecting to api.open-meteo.com",
				"Error: SHELLY_API_KEY is not set",
				"    at start (/project/index.ts:14:11)",
				"    at main (/shelly/sdk/typescript/runtime.js:88:5)"
			]
		}, true),
		entry(16, now - 58 * MINUTE, "action", "project-deployed", ["Project deployed", "Проект выпущен"], PROJECTS, "weather 0.2.3", { project: "weather", from: "0.2.2", to: "0.2.3", files: 2 }),
		{
			...entry(15, now - 2 * HOUR, "security", "file-shared", ["A public link to a file or folder was created", "Создана публичная ссылка на файл или папку"], FILES, "tank/photos/Trip 2026", { volume: "tank/photos", path: "Trip 2026", share: 2, until: now + 2 * DAY }),
			share: { status: "closed", url: null, until: now + 2 * DAY, opens: 0, lastOpenedAt: null }
		},
		entry(14, now - 3 * HOUR, "system", "backup-saved", ["Restore point saved", "Точка восстановления сохранена"], { en: "Backups", ru: "Резервные копии" }, "412 MB", { bytes: 431_808_512 }),
		entry(13, now - 5 * HOUR, "system", "backup-failed", ["Backup upload failed", "Не удалось выгрузить копию"], { en: "Backups", ru: "Резервные копии" }, "remote-unreachable", { remote: "Backblaze", error: "remote-unreachable" }, true),
		{
			...entry(12, now - 26 * HOUR, "security", "signed-in", ["Signed in", "Вход выполнен"], SIGN_IN, "MacBook Pro · 192.168.0.24", { device: "MacBook Pro", ip: "192.168.0.24", session: "s-mac" }),
			isSessionActive: true
		},
		{
			...entry(11, now - 27 * HOUR, "security", "signed-in", ["Signed in", "Вход выполнен"], SIGN_IN, "Windows PC · 192.168.0.31", { device: "Windows PC", ip: "192.168.0.31", session: "s-pc" }),
			isSessionActive: false
		},
		entry(10, now - 28 * HOUR, "system", "update-installed", ["Update installed", "Обновление установлено"], { en: "Updates", ru: "Обновления" }, "0.0.1 → 0.0.2", { from: "0.0.1", to: "0.0.2" }),
		{
			...entry(9, now - 9 * DAY, "security", "file-shared", ["A public link to a file or folder was created", "Создана публичная ссылка на файл или папку"], FILES, "tank/files/Documents/notes.md", { volume: "tank/files", path: "Documents/notes.md", share: 1, until: now - 2 * DAY }),
			share: { status: "expired", url: null, until: now - 2 * DAY, opens: 0, lastOpenedAt: null }
		},
		entry(8, now - 10 * DAY, "action", "server-renamed", ["Server renamed", "Сервер переименован"], { en: "Settings", ru: "Настройки" }, "Shelly → Home", null)
	];
	return list.map(item => (item.context?.session && endedSessions.has(item.context.session) ? { ...item, isSessionActive: false } : item));
}

const matches = (item: JournalEntry, query: JournalQuery): boolean => {
	const needle = query.query.trim().toLowerCase();
	if (query.kind && item.kind !== query.kind) return false;
	if (query.filter && item.context?.[query.filter.facet] !== query.filter.value) return false;
	return !needle || `${item.text.en} ${item.text.ru} ${item.details ?? ""}`.toLowerCase().includes(needle);
}

export const journalMock = (query: JournalQuery): JournalPage => ({
	entries: entries(Date.now()).filter(item => matches(item, query) && (!query.before || item.id < query.before)),
	hasMore: false
});

export const journalExportMock = (query: JournalQuery): JournalEntry[] => entries(Date.now()).filter(item => matches(item, query));

export const journalRelatedMock = (id: number): JournalEntry[] => {
	const all = entries(Date.now());
	const context = all.find(item => item.id === id)?.context;
	if (!context) return [];
	return all.filter(item => item.id !== id && (
		(context.project && item.context?.project === context.project)
		|| (context.ip && item.context?.ip === context.ip)
		|| (context.device && item.context?.device === context.device)
		|| (context.path && item.context?.path === context.path)
	)).slice(0, 8);
}

export const journalCloseShareMock = (share: number) => {
	closedShares.add(share);
}

export const journalEndSessionMock = (session: string) => {
	endedSessions.add(session);
}