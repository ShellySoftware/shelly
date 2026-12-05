import { ImportFolder } from "@/interfaces/import.interface";
import { ProjectFile } from "@/interfaces/projects.interface";
import { FILE_LIMIT_BYTES, fileFromBytes, pathProblem } from "@/utils/project-code.util";

const SKIPPED_FOLDERS = new Set(["node_modules", ".git", "dist", ".next", ".nuxt", ".turbo", ".cache", ".vite", ".svelte-kit", "coverage"]);
export const FOLDER_PAYLOAD_LIMIT = 60_000_000;
export const FOLDER_FILE_LIMIT = 5000;
const PATH_LIMIT = 200;
const SKIPPED_PATH_LIMIT = 300;

export class FolderTooBigError extends Error {}

export const readFolder = async (list: FileList): Promise<ImportFolder> => {
	const entries = [...list];
	const hint = (entries[0]?.webkitRelativePath.split("/")[0] || "project").slice(0, 100);
	const files: ProjectFile[] = [];
	const skipped: string[] = [];
	let payload = 0;
	for (const entry of entries) {
		const parts = entry.webkitRelativePath.split("/").slice(1);
		if (parts.length === 0 || parts.slice(0, -1).some(part => SKIPPED_FOLDERS.has(part))) continue;
		const path = parts.join("/");
		if (entry.size > FILE_LIMIT_BYTES || path.length > PATH_LIMIT || pathProblem(path, []) === "invalid") {
			if (skipped.length < FOLDER_FILE_LIMIT) skipped.push(path.slice(0, SKIPPED_PATH_LIMIT));
			continue;
		}
		const file = fileFromBytes(path, new Uint8Array(await entry.arrayBuffer()));
		payload += file.content.length;
		files.push(file);
		if (payload > FOLDER_PAYLOAD_LIMIT || files.length > FOLDER_FILE_LIMIT) throw new FolderTooBigError();
	}
	return { files: files.sort((left, right) => left.path.localeCompare(right.path)), skipped, hint }
}