import { mocked } from "@/api/mock.api";
import { RemoteStorage, RemoteStorageForm, Snapshot, Storage } from "@/interfaces/storage.interface";
import { remoteStorageMock, snapshotMock, storageMock } from "@/mock/storage.mock";

export const storageApi = {
	get: (): Promise<Storage> => mocked(() => storageMock()),
	snapshot: (): Promise<Snapshot> => mocked(() => snapshotMock(), 900),
	rollback: (_snapshot: string): Promise<void> => mocked(() => undefined, 900),
	renamePool: (name: string): Promise<string> => mocked(() => name, 2000),
	replaceDisk: (_old: string, _next: string): Promise<void> => mocked(() => undefined, 1200),
	connectRemote: (form: RemoteStorageForm): Promise<RemoteStorage> => mocked(() => remoteStorageMock(form), 1200),
	disconnectRemote: (_id: string): Promise<void> => mocked(() => undefined, 700)
}