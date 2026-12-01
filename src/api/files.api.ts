import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { command } from "@/api/tauri.api";
import { FileEntry, FileShare, FileUpload, FileVolume, TrashEntry } from "@/interfaces/files.interface";
import {
	fileCreateFolderMock, fileEmptyTrashMock, fileListMock, filePreviewMock, fileRemoveMock, fileRenameMock, fileRestoreMock, fileShareMock, fileShareCountMock, fileCloseSharesMock, fileTrashMock, fileUploadMock,
	fileVolumesMock
} from "@/mock/files.mock";
import { whileNativeDialog } from "@/utils/native-dialog.util";

const query = (params: Record<string, string>): string => new URLSearchParams(params).toString();

export const filesApi = {
	volumes: (): Promise<FileVolume[]> => previewOr(() => request<FileVolume[]>("GET", "/files/volumes"), () => fileVolumesMock()),
	list: (volume: string, path: string): Promise<FileEntry[]> => previewOr(() => request<FileEntry[]>("GET", `/files?${query({ volume, path })}`), () => fileListMock(volume, path), 250),
	createFolder: (volume: string, path: string): Promise<void> => previewOr(() => request<void>("POST", "/files/folder", { volume, path }), () => fileCreateFolderMock(volume, path), 500),
	rename: (volume: string, from: string, to: string): Promise<void> => previewOr(() => request<void>("POST", "/files/rename", { volume, from, to }), () => fileRenameMock(volume, from, to), 500),
	remove: (volume: string, path: string): Promise<void> => previewOr(() => request<void>("POST", "/files/remove", { volume, path }), () => fileRemoveMock(volume, path), 500),
	upload: (volume: string, path: string, uploads: FileUpload[]): Promise<void> => previewOr(
		() => command<number>("files_upload", { volume, path, files: uploads.flatMap(upload => (upload.path ? [upload.path] : [])) }).then(() => undefined),
		() => fileUploadMock(volume, path, uploads),
		1200
	),
	download: (volume: string, path: string, title: string): Promise<boolean> => previewOr(
		() => whileNativeDialog(() => command<boolean>("files_download", { volume, path, title })),
		() => true,
		900
	),
	previewOpen: (volume: string, path: string): Promise<string | null> => previewOr(
		() => command<string>("files_preview_open", { volume, path }),
		() => filePreviewMock(volume, path),
		300
	),
	previewClose: (url: string): void => void command("files_preview_close", { url }).catch(() => undefined),
	share: (volume: string, path: string, days: number): Promise<FileShare> => previewOr(() => request<FileShare>("POST", "/files/share", { volume, path, days }), () => fileShareMock(volume, path, days), 700),
	shareCount: (volume: string, path: string): Promise<{ count: number }> => previewOr(() => request<{ count: number }>("GET", `/files/shares?${query({ volume, path })}`), () => fileShareCountMock(volume, path), 200),
	closeShares: (volume: string, path: string): Promise<{ closed: number }> => previewOr(() => request<{ closed: number }>("POST", "/files/shares/close", { volume, path }), () => fileCloseSharesMock(volume, path), 500),
	trash: (volume: string): Promise<TrashEntry[]> => previewOr(() => request<TrashEntry[]>("GET", `/files/trash?${query({ volume })}`), () => fileTrashMock(volume), 250),
	restore: (id: number): Promise<void> => previewOr(() => request<void>("POST", "/files/trash/restore", { id }), () => fileRestoreMock(id), 500),
	emptyTrash: (volume: string): Promise<void> => previewOr(() => request<void>("POST", "/files/trash/empty", { volume }), () => fileEmptyTrashMock(volume), 700)
}