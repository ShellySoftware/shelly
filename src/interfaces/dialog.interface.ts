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