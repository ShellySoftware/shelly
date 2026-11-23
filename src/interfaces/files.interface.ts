export interface FileVolume {
	name: string;
	usedBytes: number;
	totalBytes: number;
}

export interface FileEntry {
	path: string;
	name: string;
	kind: "folder" | "file";
	sizeBytes: number;
	items: number | null;
	modifiedAt: number;
}

export interface TrashEntry {
	id: number;
	volume: string;
	path: string;
	kind: "folder" | "file";
	sizeBytes: number;
	deletedAt: number;
	expiresAt: number;
}

export interface FileShare {
	url: string;
	expiresAt: number;
}

export interface FileUpload {
	name: string;
	sizeBytes: number;
	path?: string;
}