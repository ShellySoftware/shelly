import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { PoolForm, RemoteStorage, RemoteStorageForm, Snapshot, Storage, StorageVolume } from "@/interfaces/storage.interface";
import { remoteStorageMock, snapshotMock, storageMock } from "@/mock/storage.mock";

export const storageApi = {
	get: (): Promise<Storage> => previewOr(() => request<Storage>("GET", "/storage"), () => storageMock()),
	snapshot: (): Promise<Snapshot> => previewOr(() => request<Snapshot>("POST", "/storage/snapshots"), () => snapshotMock(), 900),
	setQuota: (volume: string, quotaBytes: number | null): Promise<StorageVolume> => previewOr(
		() => request<StorageVolume>("POST", "/storage/volumes/quota", { volume, quotaBytes }),
		() => ({ name: volume, usedBytes: storageMock().volumes.find(item => item.name === volume)?.usedBytes ?? 0, quotaBytes }),
		600
	),
	rollback: (name: string): Promise<void> => previewOr(() => request<void>("POST", "/storage/snapshots/rollback", { name }), () => undefined, 900),
	scrub: (): Promise<void> => previewOr(() => request<void>("POST", "/storage/scrub"), () => undefined, 600),
	createPool: (form: PoolForm): Promise<void> => previewOr(() => request<void>("POST", "/storage/pool", form), () => undefined, 2000),
	renamePool: (name: string): Promise<string> => previewOr(() => request<{ name: string }>("POST", "/storage/pool/rename", { name }).then(renamed => renamed.name), () => name, 2000),
	attachDisk: (next: string): Promise<void> => previewOr(() => request<void>("POST", "/storage/disks/attach", { with: next }), () => undefined, 1200),
	replaceDisk: (disk: string, next: string): Promise<void> => previewOr(() => request<void>("POST", "/storage/disks/replace", { disk, with: next }), () => undefined, 1200),
	connectRemote: (form: RemoteStorageForm): Promise<RemoteStorage> => previewOr(() => request<RemoteStorage>("POST", "/storage/remotes", form), () => remoteStorageMock(form), 1200),
	disconnectRemote: (id: string): Promise<void> => previewOr(() => request<void>("DELETE", `/storage/remotes/${encodeURIComponent(id)}`), () => undefined, 700)
}