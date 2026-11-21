import { mocked } from "@/api/mock.api";
import { RemoteStorage, RemoteStorageForm, Snapshot, Storage } from "@/interfaces/storage.interface";
import { remoteStorageMock, snapshotMock, storageMock } from "@/mock/storage.mock";

export const storageApi = {
	get: (): Promise<Storage> => mocked(() => storageMock()),
	snapshot: (): Promise<Snapshot> => mocked(() => snapshotMock(), 900),
	rollback: (_snapshot: string): Promise<void> => mocked(() => undefined, 900),
	connectRemote: (form: RemoteStorageForm): Promise<RemoteStorage> => mocked(() => remoteStorageMock(form), 1200),
	disconnectRemote: (_id: string): Promise<void> => mocked(() => undefined, 700)
}