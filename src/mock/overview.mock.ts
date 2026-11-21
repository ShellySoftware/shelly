import { Overview } from "@/interfaces/overview.interface";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const TERABYTE = 1000 ** 4;

export const overviewMock = (now = Date.now()): Overview => ({
	stats: {
		usedBytes: 2.58 * TERABYTE,
		totalBytes: 4 * TERABYTE,
		pool: "tank",
		projectsRunning: 3,
		projectsTotal: 4,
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
		{ id: "files", icon: "folder", name: { en: "Home storage", ru: "Домашнее хранение" }, description: { en: "12,840 files · tank/files", ru: "12 840 файлов · tank/files" }, isRunning: true },
		{ id: "photos", icon: "camera", name: { en: "Phone photos", ru: "Фото с телефона" }, description: { en: "Picks up new photos every hour", ru: "Забирает новые фото каждый час" }, isRunning: true },
		{ id: "bot", icon: "bot", name: { en: "Telegram bot", ru: "Telegram-бот" }, description: { en: "Sends server notifications", ru: "Присылает уведомления сервера" }, isRunning: true },
		{ id: "music", icon: "music", name: { en: "Music", ru: "Музыка" }, description: { en: "Stopped by hand", ru: "Остановлен вручную" }, isRunning: false }
	],
	tasks: [
		{ id: "snapshot", kind: "snapshot", schedule: "hourly", keepsDays: 2, isOk: true, lastRunAt: now - 12 * MINUTE },
		{ id: "scrub", kind: "scrub", schedule: "monthly", keepsDays: null, isOk: true, lastRunAt: now - 3 * DAY },
		{ id: "previews", kind: "previews", schedule: "nightly", keepsDays: null, isOk: true, lastRunAt: now - 18 * HOUR },
		{ id: "cloud-copy", kind: "cloud-copy", schedule: "daily", keepsDays: null, isOk: true, lastRunAt: now - DAY }
	],
	storage: {
		pool: "tank",
		usedBytes: 2.58 * TERABYTE,
		totalBytes: 4 * TERABYTE,
		diskCount: 1,
		isMirrored: false,
		byCategory: { photos: 1.1 * TERABYTE, videos: 0.8 * TERABYTE, documents: 0.4 * TERABYTE, other: 0.28 * TERABYTE }
	},
	cpuWeek: [48, 72, 36, 56, 62, 44, 94].map((percent, index) => ({ day: now - (6 - index) * DAY, percent })),
	recentFiles: [
		{ id: "1", name: "IMG_2041.jpg", sizeBytes: 4.2e6, category: "photos", modifiedAt: now - 10 * MINUTE },
		{ id: "2", name: "Lease agreement.pdf", sizeBytes: 1.1e6, category: "documents", modifiedAt: now - DAY },
		{ id: "3", name: "Holiday 2026.mp4", sizeBytes: 2.3e9, category: "videos", modifiedAt: now - 3 * DAY },
		{ id: "4", name: "backup-notes.zip", sizeBytes: 84e6, category: "other", modifiedAt: now - 7 * DAY }
	]
})