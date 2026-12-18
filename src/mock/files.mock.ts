import { FileEntry, FileShare, FileUpload, FileVolume, TrashEntry } from "@/interfaces/files.interface";

interface Stored {
	path: string;
	kind: "folder" | "file";
	sizeBytes: number;
	modifiedAt: number;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const MEGABYTE = 1000 ** 2;
const GIGABYTE = 1000 ** 3;
const TERABYTE = 1000 ** 4;
const START = Date.now();

const folder = (path: string, daysAgo: number): Stored => ({ path, kind: "folder", sizeBytes: 0, modifiedAt: START - daysAgo * DAY });
const file = (path: string, megabytes: number, daysAgo: number): Stored => ({ path, kind: "file", sizeBytes: Math.round(megabytes * MEGABYTE), modifiedAt: START - daysAgo * DAY });

const stored: Record<string, Stored[]> = {
	"tank/files": [
		folder("Documents", 1), folder("Documents/Work", 3), folder("Photos", 9), folder("Photos/2026", 9), folder("Videos", 40),
		file("Documents/contract.pdf", 2.4, 0.1), file("Documents/taxes-2026.xlsx", 0.3, 12), file("Documents/notes.md", 0.01, 1),
		file("Documents/Work/plan.docx", 0.8, 3), file("Documents/Work/budget.xlsx", 0.2, 5),
		file("Photos/2026/IMG_2041.jpg", 4.1, 9), file("Photos/2026/IMG_2042.jpg", 3.8, 9), file("Photos/2026/IMG_2043.jpg", 4.4, 9),
		file("Videos/trip.mkv", 3200, 40), file("readme.txt", 0.002, 120)
	],
	"tank/photos": [
		folder("inbox", 0.1), folder("2026", 2), folder("2026/11", 2),
		file("inbox/IMG_3310.jpg", 5.2, 0.1), file("inbox/IMG_3311.jpg", 4.9, 0.1),
		file("2026/11/IMG_3201.jpg", 4.6, 2), file("2026/11/IMG_3202.jpg", 5.0, 2), file("2026/11/IMG_3203.heic", 2.2, 3)
	],
	"tank/music": [
		folder("Albums", 60), folder("Albums/Night Drive", 60),
		file("Albums/Night Drive/01 Intro.flac", 28, 60), file("Albums/Night Drive/02 Highway.flac", 41, 60), file("playlist.m3u", 0.001, 14)
	],
	"tank/apps": []
}

const totals: Record<string, number> = { "tank/files": 1.9 * TERABYTE, "tank/photos": 0.52 * TERABYTE, "tank/music": 0.16 * TERABYTE, "tank/apps": 4 * GIGABYTE }

let trash: (TrashEntry & { content: Stored[] })[] = [
	{
		id: 1, volume: "tank/files", path: "Documents/old-draft.docx", kind: "file", sizeBytes: 0.6 * MEGABYTE, deletedAt: START - 4 * DAY, expiresAt: START + 26 * DAY,
		content: [file("Documents/old-draft.docx", 0.6, 30)]
	}
];
let nextTrashId = 2;

const SAMPLES = "Samples";

if (typeof window !== "undefined" && "__webviewPreview" in window) {
	void fetch("/__preview-samples/list.json").then(response => (response.ok ? response.json() : [])).then((list: { name: string; sizeBytes: number }[]) => {
		if (list.length === 0) return;
		stored["tank/files"].push(folder(SAMPLES, 0.5), ...list.map(item => ({ path: `${SAMPLES}/${item.name}`, kind: "file" as const, sizeBytes: item.sizeBytes, modifiedAt: START - DAY })));
	}).catch(() => undefined);
}

let previewOpens = 0;

export const filePreviewMock = (volume: string, path: string): string | null => (
	volume === "tank/files" && path.startsWith(`${SAMPLES}/`) ? `/__preview-samples/${encodeURIComponent(path.slice(SAMPLES.length + 1))}?open=${++previewOpens}` : null
);

const base = (path: string): string => path.slice(path.lastIndexOf("/") + 1);
const parent = (path: string): string => (path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "");
const under = (item: Stored, path: string): boolean => item.path === path || item.path.startsWith(`${path}/`);
const entries = (volume: string): Stored[] => {
	const list = stored[volume];
	if (!list) throw { status: 404, code: "not-found", details: {} }
	return list;
}

export const fileVolumesMock = (): FileVolume[] => ("__previewNoVolumes" in window ? [] : Object.keys(stored)).map(name => ({ name, usedBytes: totals[name], totalBytes: 4 * TERABYTE }));

export const fileListMock = (volume: string, path: string): FileEntry[] => {
	const list = entries(volume);
	if (path && !list.some(item => item.path === path && item.kind === "folder")) throw { status: 404, code: "not-found", details: {} }
	return list.filter(item => parent(item.path) === path).map(item => {
		const inside = list.filter(other => other.path.startsWith(`${item.path}/`));
		return {
			path: item.path,
			name: base(item.path),
			kind: item.kind,
			sizeBytes: item.kind === "folder" ? inside.reduce((sum, other) => sum + other.sizeBytes, 0) : item.sizeBytes,
			items: item.kind === "folder" ? inside.filter(other => parent(other.path) === item.path).length : null,
			modifiedAt: item.modifiedAt
		}
	});
}

const assertFree = (volume: string, path: string): void => {
	if (entries(volume).some(item => item.path === path)) throw { status: 409, code: "file-exists", details: {} }
}

export const fileCreateFolderMock = (volume: string, path: string): void => {
	assertFree(volume, path);
	entries(volume).push({ path, kind: "folder", sizeBytes: 0, modifiedAt: Date.now() });
}

export const fileRenameMock = (volume: string, from: string, to: string): void => {
	assertFree(volume, to);
	entries(volume).forEach(item => {
		if (under(item, from)) item.path = `${to}${item.path.slice(from.length)}`;
	});
}

export const fileRemoveMock = (volume: string, path: string): void => {
	const list = entries(volume);
	const removed = list.filter(item => under(item, path));
	const target = removed.find(item => item.path === path);
	if (!target) return;
	stored[volume] = list.filter(item => !under(item, path));
	trash = [{
		id: nextTrashId++, volume, path, kind: target.kind, sizeBytes: removed.reduce((sum, item) => sum + item.sizeBytes, 0),
		deletedAt: Date.now(), expiresAt: Date.now() + 30 * DAY, content: removed
	}, ...trash];
}

export const fileUploadMock = (volume: string, path: string, uploads: FileUpload[]): void => {
	const list = entries(volume);
	uploads.forEach(upload => {
		const target = path ? `${path}/${upload.name}` : upload.name;
		const existing = list.find(item => item.path === target);
		if (existing) Object.assign(existing, { sizeBytes: upload.sizeBytes, modifiedAt: Date.now() });
		else list.push({ path: target, kind: "file", sizeBytes: upload.sizeBytes, modifiedAt: Date.now() });
	});
}

const shares = new Map<string, number>([["tank/files/Documents", 2]]);

export const fileShareMock = (volume: string, path: string, days: number): FileShare => {
	shares.set(`${volume}/${path}`, (shares.get(`${volume}/${path}`) ?? 0) + 1);
	return {
		url: `https://files.example.com/share/${btoa(encodeURIComponent(`${volume}/${path}`)).replace(/[^a-z0-9]/gi, "").slice(0, 16).toLowerCase()}`,
		expiresAt: Date.now() + days * DAY
	}
}

export const fileShareCountMock = (volume: string, path: string): { count: number } => ({ count: shares.get(`${volume}/${path}`) ?? 0 });

export const fileCloseSharesMock = (volume: string, path: string): { closed: number } => {
	const closed = shares.get(`${volume}/${path}`) ?? 0;
	shares.delete(`${volume}/${path}`);
	return { closed }
}

export const fileTrashMock = (volume: string): TrashEntry[] => trash.filter(item => item.volume === volume).map(({ content: _content, ...item }) => item);

export const fileRestoreMock = (id: number): void => {
	const item = trash.find(candidate => candidate.id === id);
	if (!item) return;
	const list = entries(item.volume);
	if (list.some(existing => existing.path === item.path)) throw { status: 409, code: "file-exists", details: {} }
	const folders = item.path.split("/").slice(0, -1).map((_, index, parts) => parts.slice(0, index + 1).join("/"));
	folders.forEach(path => {
		if (!list.some(existing => existing.path === path)) list.push({ path, kind: "folder", sizeBytes: 0, modifiedAt: Date.now() });
	});
	list.push(...item.content);
	trash = trash.filter(candidate => candidate.id !== id);
}

export const fileEmptyTrashMock = (volume: string): void => {
	trash = trash.filter(item => item.volume !== volume);
}