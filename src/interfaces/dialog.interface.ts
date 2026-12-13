export interface PickedFile {
	path: string;
	name: string;
	sizeBytes: number;
}

export interface PickedImage {
	name: string;
	sizeBytes: number;
	dataUrl: string | null;
}

export interface FolderFile {
	path: string;
	sizeBytes: number;
	base64: string | null;
}

export interface PickedFolder {
	name: string;
	files: FolderFile[];
}