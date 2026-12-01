import { ProjectFile } from "@/interfaces/projects.interface";

export type ImportFix = "skip-files" | "move-to-ui" | "add-config" | "add-sdk" | "add-entry" | "resolve-aliases" | "add-extensions" | "type-imports" | "use-build-script" | "relative-paths";

export type ImportFindingCode =
	| "no-files" | "skipped-files" | "ui-at-root" | "no-config" | "config-invalid" | "no-sdk" | "no-entry" | "server-framework" | "database"
	| "path-alias" | "import-extension" | "type-import" | "unsupported-syntax" | "build-script" | "absolute-paths";

export interface ImportFinding {
	code: ImportFindingCode;
	severity: "blocker" | "warning";
	fix: ImportFix | null;
	paths: string[];
	details: Record<string, string>;
}

export interface ImportReport {
	id: string;
	name: string;
	fileCount: number;
	findings: ImportFinding[];
}

export interface ImportFolder {
	files: ProjectFile[];
	skipped: string[];
	hint: string;
}