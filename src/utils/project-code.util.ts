import { CompletionSource } from "@codemirror/autocomplete";
import { Project, ProjectFile } from "@/interfaces/projects.interface";
import { SdkDoc } from "@/interfaces/sdk.interface";
import { pickLocalized } from "@/utils/format.util";

export const INTERFACE_FILE = "ui/index.html";
export const PROTECTED_FILES = ["shelly.config.ts", "src/main.ts", "package.json"];

export type CodeProblem = "package-json" | "sdk-dependency" | "config-import" | "config-define" | "config-id";
export type PathProblem = "invalid" | "exists";

export interface FileRow {
	kind: "folder" | "file";
	path: string;
	name: string;
	depth: number;
}

export const fileRows = (paths: string[], closed: string[], folder = "", depth = 0): FileRow[] => {
	const inside = paths.filter(path => path.startsWith(folder));
	const folders = [...new Set(inside.flatMap(path => (path.slice(folder.length).includes("/") ? [path.slice(folder.length).split("/")[0]] : [])))].sort();
	const files = inside.filter(path => path.length > folder.length && !path.slice(folder.length).includes("/")).sort();
	return [
		...folders.flatMap(name => {
			const path = `${folder}${name}`;
			return [{ kind: "folder" as const, path, name, depth }, ...(closed.includes(path) ? [] : fileRows(paths, closed, `${path}/`, depth + 1))];
		}),
		...files.map(path => ({ kind: "file" as const, path, name: path.slice(folder.length), depth }))
	];
}

export const projectInterface = (project: Project): string | null => project.files.find(file => file.path === INTERFACE_FILE)?.content ?? null;

export const pathProblem = (path: string, paths: string[]): PathProblem | null => {
	if (!/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(path) || path.split("/").some(part => /^\.+$/.test(part))) return "invalid";
	return paths.some(existing => existing === path || existing.startsWith(`${path}/`)) ? "exists" : null;
}

export const codeProblems = (id: string, files: ProjectFile[]): CodeProblem[] => {
	const problems: CodeProblem[] = [];
	const manifest = files.find(file => file.path === "package.json")?.content ?? "";
	const config = files.find(file => file.path === "shelly.config.ts")?.content ?? "";
	try {
		const parsed: unknown = JSON.parse(manifest);
		const dependencies = typeof parsed === "object" && parsed !== null ? (parsed as { dependencies?: Record<string, unknown> }).dependencies : undefined;
		if (typeof dependencies?.["@shelly/sdk"] !== "string") problems.push("sdk-dependency");
	} catch {
		problems.push("package-json");
	}
	if (!/import\s*\{[^}]*\bdefineProject\b[^}]*\}\s*from\s*["']@shelly\/sdk["']/.test(config)) problems.push("config-import");
	if (!/export\s+default\s+defineProject\s*\(/.test(config)) problems.push("config-define");
	if (!new RegExp(`\\bid:\\s*["']${id}["']`).test(config)) problems.push("config-id");
	return problems;
}

export const sdkCompletions = (docs: SdkDoc[], settingKeys: string[], language: string): CompletionSource => context => {
	const member = context.matchBefore(/\b\w+\.\w*$/);
	if (member) {
		const name = member.text.slice(0, member.text.indexOf("."));
		const options = name === "settings"
			? settingKeys.map(label => ({ label, type: "property" }))
			: docs.filter(doc => doc.name.startsWith(`${name}.`)).map(doc => ({
				label: doc.name.slice(name.length + 1),
				detail: doc.signature.slice(doc.signature.indexOf("(")),
				info: pickLocalized(doc.summary, language),
				type: "method"
			}));
		return options.length > 0 ? { from: member.from + name.length + 1, options, validFor: /^\w*$/ } : null;
	}
	const word = context.matchBefore(/\w+$/);
	if (!word && !context.explicit) return null;
	return {
		from: word ? word.from : context.pos,
		options: [...new Set(docs.map(doc => doc.name.split(".")[0]))].map(label => {
			const doc = docs.find(item => item.name === label);
			return { label, detail: doc ? doc.signature.slice(label.length) : "@shelly/sdk", info: doc ? pickLocalized(doc.summary, language) : undefined, type: doc ? "function" : "variable" }
		}),
		validFor: /^\w*$/
	}
}

export const sdkDocAt = (docs: SdkDoc[], text: string): SdkDoc | null => docs.find(doc => doc.name === text) ?? docs.find(doc => text.endsWith(`.${doc.name}`)) ?? null;