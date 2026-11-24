import { call, request } from "@/api/http.api";
import { isPreview, mocked, previewOr } from "@/api/mock.api";
import { subscribe } from "@/api/tauri.api";
import { BackupCopy, BackupSave, BackupScheduleForm, BackupState } from "@/interfaces/backup.interface";
import { backupCopiesMock, backupStateMock } from "@/mock/backup.mock";

export const backupApi = {
	save: (title: string, fileName: string, input: BackupSave): Promise<boolean> => (
		isPreview() ? mocked(() => true, 2500) : call<boolean>("backup_save", { title, fileName, ...input })
	),
	restore: (title: string, setupKey: string, password: string): Promise<{ projects: number } | null> => (
		isPreview() ? mocked(() => ({ projects: 4 }), 2500) : call<{ projects: number } | null>("backup_restore", { title, setupKey, password })
	),
	state: (): Promise<BackupState> => previewOr(() => request<BackupState>("GET", "/backup/schedule"), () => backupStateMock()),
	schedule: (form: BackupScheduleForm): Promise<void> => previewOr(() => request<void>("POST", "/backup/schedule", form), () => undefined, 1200),
	unschedule: (): Promise<void> => previewOr(() => request<void>("DELETE", "/backup/schedule"), () => undefined, 600),
	restoreVolumes: (): Promise<void> => previewOr(() => request<void>("POST", "/backup/volumes/restore"), () => undefined, 600),
	runNow: (): Promise<void> => previewOr(() => request<void>("POST", "/backup/schedule/run"), () => undefined, 600),
	copies: (): Promise<BackupCopy[]> => previewOr(() => request<BackupCopy[]>("GET", "/backup/copies"), () => backupCopiesMock(), 900),
	download: (title: string, name: string): Promise<boolean> => (
		isPreview() ? mocked(() => true, 2500) : call<boolean>("backup_download", { title, name })
	),
	onProgress: (handler: (bytes: number) => void): (() => void) => subscribe<number>("backup:progress", handler)
}