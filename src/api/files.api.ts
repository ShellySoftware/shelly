import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { command, commandBytes } from "@/api/tauri.api";
import { FileEntry, FileShare, FileUpload, FileVolume, TrashEntry } from "@/interfaces/files.interface";
import {
	fileCreateFolderMock, fileEmptyTrashMock, fileListMock, filePreviewMock, fileRemoveMock, fileRenameMock, fileRestoreMock, fileShareMock, fileShareCountMock, fileCloseSharesMock, fileTrashMock, fileUploadMock,
	fileVolumesMock
} from "@/mock/files.mock";
import { whileNativeDialog } from "@/utils/native-dialog.util";

const query = (params: Record<string, string>): string => new URLSearchParams(params).toString();
const CHUNK_BYTES = 8 * 1024 * 1024;
const uploadId = (): string => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");

const uploadFile = async (volume: string, path: string, file: File): Promise<void> => {
	const upload = uploadId();
	try {
		for (let offset = 0; offset < file.size; offset += CHUNK_BYTES) {
			const bytes = new Uint8Array(await file.slice(offset, offset + CHUNK_BYTES).arrayBuffer());
			await commandBytes<void>("files_upload_chunk", bytes, { "x-upload": upload });
		}
		await command<void>("files_upload_staged", { volume, path, name: file.name, upload });
	} catch (caught) {
		void command("files_upload_discard", { upload }).catch(() => undefined);
		throw caught;
	}
}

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
	uploadDropped: (volume: string, path: string, file: File): Promise<void> => previewOr(
		() => uploadFile(volume, path, file),
		() => fileUploadMock(volume, path, [{ name: file.name, sizeBytes: file.size }]),
		400
	),
	download: (volume: string, path: string, title: string): Promise<boolean> => previewOr(
		() => whileNativeDialog(() => command<boolean>("files_download", { volume, path, title })),
		() => true,
		900
	),
	downloadMany: (volume: string, paths: string[], title: string): Promise<number | null> => previewOr(
		() => whileNativeDialog(() => command<number | null>("files_download_many", { volume, paths, title })),
		() => paths.length,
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