import { mocked } from "@/api/mock.api";
import { FileEntry, FileShare, FileUpload, FileVolume, TrashEntry } from "@/interfaces/files.interface";
import {
	fileCreateFolderMock, fileEmptyTrashMock, fileListMock, fileRemoveMock, fileRenameMock, fileRestoreMock, fileShareMock, fileTrashMock, fileUploadMock,
	fileVolumesMock
} from "@/mock/files.mock";

export const filesApi = {
	volumes: (): Promise<FileVolume[]> => mocked(() => fileVolumesMock()),
	list: (volume: string, path: string): Promise<FileEntry[]> => mocked(() => fileListMock(volume, path), 250),
	createFolder: (volume: string, path: string): Promise<void> => mocked(() => fileCreateFolderMock(volume, path), 500),
	rename: (volume: string, from: string, to: string): Promise<void> => mocked(() => fileRenameMock(volume, from, to), 500),
	remove: (volume: string, path: string): Promise<void> => mocked(() => fileRemoveMock(volume, path), 500),
	upload: (volume: string, path: string, uploads: FileUpload[]): Promise<void> => mocked(() => fileUploadMock(volume, path, uploads), 1200),
	share: (volume: string, path: string, days: number): Promise<FileShare> => mocked(() => fileShareMock(volume, path, days), 700),
	trash: (volume: string): Promise<TrashEntry[]> => mocked(() => fileTrashMock(volume), 250),
	restore: (id: number): Promise<void> => mocked(() => fileRestoreMock(id), 500),
	emptyTrash: (volume: string): Promise<void> => mocked(() => fileEmptyTrashMock(volume), 700)
}