import { Overview } from "@/interfaces/overview.interface";
import { SITE_LOGO } from "@/mock/projects.mock";
import { storageMock } from "@/mock/storage.mock";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const TERABYTE = 1000 ** 4;
const GIGABYTE = 1000 ** 3;

export const overviewMock = (now = Date.now(), pool = storageMock(now)): Overview => ({
	stats: {
		usedBytes: 2.58 * TERABYTE,
		totalBytes: 4 * TERABYTE,
		pool: "tank",
		projectsRunning: 3,
		projectsFailing: 1,
		projectsTotal: 5,
		lastSnapshotAt: now - 12 * MINUTE,
		snapshotsToday: 24,
		bootedAt: now - 18 * DAY - 5 * HOUR,
		system: "Ubuntu 26.04"
	},
	statsHistory: {
		space: [20, 30, 14, 34, 24, 30, 18, 26],
		projects: [26, 30, 30, 22, 30, 30, 34, 30],
		snapshots: [18, 24, 30, 22, 34, 28, 30, 32],
		uptime: [10, 14, 18, 22, 26, 28, 30, 34]
	},
	projects: [
		{ id: "notes", icon: "folder", logo: null, name: { en: "Notes", ru: "Заметки" }, description: { en: "Family notes in Python", ru: "Семейные заметки на Python" }, isRunning: false, isFailing: true },
		{ id: "files", icon: "folder", logo: SITE_LOGO, name: { en: "Home storage", ru: "Домашнее хранение" }, description: { en: "12,840 files · tank/files", ru: "12 840 файлов · tank/files" }, isRunning: true, isFailing: false },
		{ id: "photos", icon: "camera", logo: null, name: { en: "Phone photos", ru: "Фото с телефона" }, description: { en: "Picks up new photos every hour", ru: "Забирает новые фото каждый час" }, isRunning: true, isFailing: false },
		{ id: "bot", icon: "bot", logo: null, name: { en: "Telegram bot", ru: "Telegram-бот" }, description: { en: "Sends server notifications", ru: "Присылает уведомления сервера" }, isRunning: true, isFailing: false },
		{ id: "music", icon: "music", logo: null, name: { en: "Music", ru: "Музыка" }, description: { en: "Stopped by hand", ru: "Остановлен вручную" }, isRunning: false, isFailing: false }
	],
	tasks: [
		{ id: "files:trash", name: "clean-trash", project: { en: "Home storage", ru: "Домашнее хранение" }, schedule: { en: "every day", ru: "каждый день" }, isOk: true, lastRunAt: now - 9 * HOUR },
		{ id: "photos:pick-up", name: "pick-up", project: { en: "Phone photos", ru: "Фото с телефона" }, schedule: { en: "every hour", ru: "каждый час" }, isOk: true, lastRunAt: now - 12 * MINUTE },
		{ id: "files:cloud-copy", name: "cloud-copy", project: { en: "Home storage", ru: "Домашнее хранение" }, schedule: { en: "on schedule 0 2 * * *", ru: "по расписанию 0 2 * * *" }, isOk: false, lastRunAt: now - 10 * HOUR },
		{ id: "music:rescan", name: "rescan", project: { en: "Music", ru: "Музыка" }, schedule: { en: "every 24h", ru: "каждые 24 ч" }, isOk: true, lastRunAt: now - 20 * HOUR },
		{ id: "notes:month-report", name: "month-report", project: { en: "Notes", ru: "Заметки" }, schedule: { en: "on schedule 0 9 1 * *", ru: "по расписанию 0 9 1 * *" }, isOk: null, lastRunAt: null }
	],
	storage: {
		pool: "tank",
		usedBytes: 2.58 * TERABYTE,
		totalBytes: 4 * TERABYTE,
		diskCount: pool.vdevs.reduce((sum, vdev) => sum + vdev.disks.length, 0),
		groupCount: pool.vdevs.length,
		layout: pool.vdevs[0].kind,
		isDegraded: pool.pool?.state !== "online",
		byCategory: { photos: 1.1 * TERABYTE, videos: 0.8 * TERABYTE, documents: 0.4 * TERABYTE, other: 0.28 * TERABYTE }
	},
	remotes: [{ name: "archive", usedBytes: 182 * GIGABYTE, objects: 48210 }],
	cpuWeek: [48, 72, 36, 56, 62, 44, 94].map((percent, index) => ({ day: now - (6 - index) * DAY, percent })),
	memory: {
		usedBytes: 6.2 * GIGABYTE,
		totalBytes: 16 * GIGABYTE,
		week: [34, 38, 36, 41, 44, 37, 39].map((percent, index) => ({ day: now - (6 - index) * DAY, percent }))
	},
	recentFiles: [
		{ id: "1", volume: "tank/files", path: "Photos/2026/IMG_2041.jpg", name: "IMG_2041.jpg", sizeBytes: 4.2e6, category: "photos", modifiedAt: now - 10 * MINUTE },
		{ id: "2", volume: "tank/files", path: "Documents/contract.pdf", name: "contract.pdf", sizeBytes: 1.1e6, category: "documents", modifiedAt: now - DAY },
		{ id: "3", volume: "tank/files", path: "Videos/trip.mkv", name: "trip.mkv", sizeBytes: 2.3e9, category: "videos", modifiedAt: now - 3 * DAY },
		{ id: "4", volume: "tank/photos", path: "inbox/IMG_3310.jpg", name: "IMG_3310.jpg", sizeBytes: 5.2e6, category: "photos", modifiedAt: now - 7 * DAY },
		{ id: "5", volume: "tank/files", path: "Documents/taxes-2026.xlsx", name: "taxes-2026.xlsx", sizeBytes: 220e3, category: "documents", modifiedAt: now - 9 * DAY }
	]
});