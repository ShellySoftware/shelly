const DATABASE = "shelly";
const STORE = "cache";

let opened: Promise<IDBDatabase> | null = null;

const database = (): Promise<IDBDatabase> => {
	opened ??= new Promise((resolve, reject) => {
		const request = indexedDB.open(DATABASE, 1);
		request.onupgradeneeded = () => request.result.createObjectStore(STORE);
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
	return opened;
}

const run = <T,>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => database().then(db => new Promise<T>((resolve, reject) => {
	const request = action(db.transaction(STORE, mode).objectStore(STORE));
	request.onsuccess = () => resolve(request.result);
	request.onerror = () => reject(request.error);
}));

export const localCache = {
	get: <T,>(key: string): Promise<T | undefined> => run<T | undefined>("readonly", store => store.get(key) as IDBRequest<T | undefined>).catch(() => undefined),
	set: (key: string, value: unknown): Promise<void> => run("readwrite", store => store.put(value, key)).then(() => undefined, () => undefined),
	remove: (key: string): Promise<void> => run("readwrite", store => store.delete(key)).then(() => undefined, () => undefined)
}