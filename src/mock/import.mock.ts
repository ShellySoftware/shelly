import { ImportFolder, ImportReport } from "@/interfaces/import.interface";
import { Project } from "@/interfaces/projects.interface";
import { importMock } from "@/mock/github.mock";
import { projectMock } from "@/mock/projects.mock";

const idOf = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+|-+$/g, "").slice(0, 32) || "imported-project";

export const importReportMock = (source: string, folder?: ImportFolder): ImportReport => {
	const name = source.trim().replace(/\.git$/, "").split("/").filter(Boolean).pop() ?? "project";
	if (!folder && !/^[A-Za-z0-9._-]+$/.test(name)) throw { status: 400, code: "invalid-input", details: { fields: ["source"] } };
	if (name === "private-thing") throw { status: 409, code: "repository-private", details: {} };
	if (name === "clean") return { id: idOf(name), name, fileCount: 12, findings: [] };
	return {
		id: idOf(name),
		name,
		fileCount: folder?.files.length ?? 48,
		findings: [
			...(folder && folder.skipped.length > 0 ? [{ code: "skipped-files" as const, severity: "warning" as const, fix: null, paths: folder.skipped, details: { limit: "10000000" } }] : []),
			{ code: "no-config", severity: "blocker", fix: "add-config", paths: ["shelly.config.ts"], details: { id: idOf(name) } },
			{ code: "no-entry", severity: "blocker", fix: "add-entry", paths: ["src/main.ts"], details: { entry: "src/index.ts" } },
			{ code: "server-framework", severity: "warning", fix: null, paths: ["package.json"], details: { packages: "express" } },
			{ code: "database", severity: "warning", fix: null, paths: ["package.json"], details: { packages: "mysql2" } },
			{ code: "import-extension", severity: "warning", fix: "add-extensions", paths: ["src/index.ts", "src/routes/albums.ts", "src/routes/photos.ts", "src/lib/storage.ts", "src/lib/thumbnails.ts"], details: {} },
			{ code: "type-import", severity: "warning", fix: "type-imports", paths: ["src/routes/albums.ts"], details: {} },
			{ code: "unsupported-syntax", severity: "warning", fix: null, paths: ["src/lib/storage.ts"], details: { kinds: "enum, parameter-properties" } },
			{ code: "build-script", severity: "warning", fix: "use-build-script", paths: ["ui/package.json"], details: { script: "vite build && node prerender.mjs" } }
		]
	}
}

export const importRepositoryMock = (source: string, id: string): Project => importMock(source, id);

export const importFolderMock = (id: string): Project => {
	if (id === "taken") throw { status: 409, code: "already-exists", details: { id } };
	return projectMock(id);
}