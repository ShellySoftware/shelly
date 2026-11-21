import { Localized } from "@/interfaces/localized.interface";
import { Task, TaskRun } from "@/interfaces/tasks.interface";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

let nextRunId = 1000;

const runs = (now: number, step: number, durationMs: number, outputs: string[], failedAt: number[] = []): TaskRun[] => outputs.map((output, index) => ({
	id: nextRunId++,
	startedAt: now - (index + 0.4) * step,
	durationMs: Math.round(durationMs * (1 + (index % 3) * 0.15)),
	result: failedAt.includes(index) ? "failed" : "success",
	output
}));

const project = (id: string, en: string, ru: string, isRunning = true): Task["owner"] => ({ kind: "project", id, name: { en, ru }, isRunning });
const text = (en: string, ru: string): Localized => ({ en, ru });

export const tasksMock = (now = Date.now()): Task[] => [
	{
		id: "core:snapshot-hourly", name: text("Hourly restore point", "Точка восстановления каждый час"), owner: { kind: "core" },
		schedule: text("every hour", "каждый час"), scheduleSource: "1h", isEnabled: true, nextRunAt: now + 36 * MINUTE,
		runs: runs(now, HOUR, 900, ["snapshot tank@auto created", "snapshot tank@auto created", "snapshot tank@auto created", "snapshot tank@auto created"])
	},
	{
		id: "core:smart", name: text("Disk health check", "Проверка здоровья дисков"), owner: { kind: "core" },
		schedule: text("every day", "каждый день"), scheduleSource: "1d", isEnabled: true, nextRunAt: now + 14 * HOUR,
		runs: runs(now, DAY, 4200, ["sda: healthy · 34 °C · reallocated 0", "sda: healthy · 33 °C · reallocated 0", "sda: healthy · 35 °C · reallocated 0"])
	},
	{
		id: "core:scrub", name: text("Pool check", "Проверка пула"), owner: { kind: "core" },
		schedule: text("on Sundays at 03:00", "по воскресеньям в 03:00"), scheduleSource: "0 3 * * 0", isEnabled: true, nextRunAt: now + 4 * DAY,
		runs: runs(now, 7 * DAY, 3 * HOUR + 12 * MINUTE, ["scrub finished: 2.58 TB checked, 0 errors", "scrub finished: 2.51 TB checked, 0 errors"])
	},
	{
		id: "files:trash", name: text("Clean the trash", "Очистка корзины"), owner: project("files", "Home storage", "Домашнее хранение"),
		schedule: text("every day", "каждый день"), scheduleSource: "1d", isEnabled: true, nextRunAt: now + 9 * HOUR,
		runs: runs(now, DAY, 2100, ["trash cleaned: 17 files · 1.1 GB", "trash cleaned: 0 files", "trash cleaned: 3 files · 40 MB"])
	},
	{
		id: "files:cloud-copy", name: text("Cloud copy", "Копия в облако"), owner: project("files", "Home storage", "Домашнее хранение"),
		schedule: text("every night at 02:00", "каждую ночь в 02:00"), scheduleSource: "0 2 * * *", isEnabled: true, nextRunAt: now + 19 * HOUR,
		runs: runs(now, DAY, 3 * MINUTE + 12000, ["r2 archive: 403 Forbidden — check the storage keys", "copied 128 files → r2 archive", "copied 41 files → r2 archive"], [0])
	},
	{
		id: "photos:pickup", name: text("Pick up phone photos", "Забрать фото с телефона"), owner: project("photos", "Phone photos", "Фото с телефона"),
		schedule: text("every hour", "каждый час"), scheduleSource: "1h", isEnabled: true, nextRunAt: now + 12 * MINUTE,
		runs: runs(now, HOUR, 6400, ["6 new photos copied", "nothing new", "phone is not at home, check skipped", "23 new photos copied"])
	},
	{
		id: "music:rescan", name: text("Rescan the library", "Пересканировать библиотеку"), owner: project("music", "Music", "Музыка", false),
		schedule: text("every 24 hours", "каждые 24 часа"), scheduleSource: "24h", isEnabled: true, nextRunAt: null,
		runs: runs(now - 3 * DAY, DAY, 48000, ["rescan finished: 1 842 tracks"])
	}
];

export const taskRunMock = (id: string, now = Date.now()): TaskRun => {
	if (id === "files:cloud-copy") return { id: nextRunId++, startedAt: now, durationMs: 1800, result: "failed", output: "r2 archive: 403 Forbidden — check the storage keys" }
	return { id: nextRunId++, startedAt: now, durationMs: 1500, result: "success", output: "finished by hand" }
}