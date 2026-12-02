import { CompletionSource } from "@codemirror/autocomplete";
import { Diagnostic } from "@codemirror/lint";
import { parse, TomlError } from "smol-toml";
import { PROJECT_LANGUAGES, ProjectLanguage } from "@/interfaces/projects.interface";
import { SdkDoc } from "@/interfaces/sdk.interface";
import { pickLocalized } from "@/utils/format.util";

export const CONFIG_FILE = "shelly.toml";
export const LEGACY_CONFIG_FILE = "shelly.config.ts";
export const UI_FRAMEWORKS = ["react", "vue"] as const;

const TOP_KEYS = ["id", "language", "name", "description", "icon"];
const ICON_PATTERN = /^(?!.*(?:^|\/)\.{1,2}(?:\/|$))[\w.-]+(?:\/[\w.-]+)*\.(png|jpe?g|webp|gif|svg|ico)$/i;
const LIST_PERMISSIONS = ["network", "volumes", "remotes", "devices"];
const FLAG_PERMISSIONS = ["public", "domain", "jobs", "notifications"];
const UI_KEYS = ["framework", "build", "output"];
const SETTING_TYPES: Record<string, string[]> = { number: ["min", "max", "default"], choice: ["options"], volume: [], toggle: [], folders: [], secret: [] }
const SECTIONS = ["permissions", "settings", "ui"];
const ID_PATTERN = /^[a-z][a-z0-9-]{1,31}$/;

export interface ShellyToml {
	id: unknown;
	language: unknown;
	framework: unknown;
}

const isTable = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Date);

export const readShellyToml = (text: string): ShellyToml | null => {
	try {
		const parsed = parse(text) as Record<string, unknown>;
		return { id: parsed.id, language: parsed.language ?? "typescript", framework: isTable(parsed.ui) ? parsed.ui.framework : undefined }
	} catch {
		return null;
	}
}

const lineRange = (text: string, line: number): { from: number; to: number } => {
	const lines = text.split("\n");
	const index = Math.min(Math.max(line, 1), lines.length) - 1;
	const from = lines.slice(0, index).reduce((sum, item) => sum + item.length + 1, 0);
	return { from, to: from + lines[index].length }
}

const keyLine = (text: string, section: string | null, key: string): number => {
	const lines = text.split("\n");
	let current: string | null = null;
	for (const [index, line] of lines.entries()) {
		const header = /^\s*\[\s*([^\]]+?)\s*\]/.exec(line)?.[1] ?? null;
		if (header !== null) {
			current = header;
			if (section !== null && key === "" && header === section) return index + 1;
			continue;
		}
		if (current === section && new RegExp(`^\\s*"?${key.replace(/[-.]/g, "\\$&")}"?\\s*=`).test(line)) return index + 1;
	}
	return 1;
}

export const tomlDiagnostics = (text: string): Diagnostic[] => {
	let parsed: Record<string, unknown>;
	try {
		parsed = parse(text) as Record<string, unknown>;
	} catch (error) {
		const line = error instanceof TomlError ? error.line : 1;
		return [{ ...lineRange(text, line), severity: "error", message: (error instanceof Error ? error.message : String(error)).split("\n")[0], source: "TOML" }];
	}
	const found: Diagnostic[] = [];
	const report = (section: string | null, key: string, message: string) => found.push({ ...lineRange(text, keyLine(text, section, key)), severity: "error", message, source: "shelly.toml" });
	const known = (table: Record<string, unknown>, keys: string[], section: string | null) => {
		for (const key of Object.keys(table)) if (!keys.includes(key)) report(section, key, `${key} is not a known key — use ${keys.join(", ")}`);
	}
	known(parsed, [...TOP_KEYS, ...SECTIONS], null);
	if (typeof parsed.id !== "string" || !ID_PATTERN.test(parsed.id)) report(null, "id", "id must be 2–32 small latin letters, digits or -");
	if (parsed.icon !== undefined && (typeof parsed.icon !== "string" || !ICON_PATTERN.test(parsed.icon))) report(null, "icon", "icon must be a picture inside the project, like icon.png or assets/logo.svg (png, jpg, webp, gif, svg or ico)");
	if (parsed.language !== undefined && !PROJECT_LANGUAGES.includes(parsed.language as ProjectLanguage)) report(null, "language", `language can be ${PROJECT_LANGUAGES.join(" or ")}`);
	if (parsed.permissions !== undefined) {
		if (!isTable(parsed.permissions)) report(null, "permissions", "permissions must be a table: [permissions]");
		else {
			known(parsed.permissions, [...LIST_PERMISSIONS, ...FLAG_PERMISSIONS], "permissions");
			for (const key of LIST_PERMISSIONS) {
				const value = parsed.permissions[key];
				if (value !== undefined && (!Array.isArray(value) || !value.every(item => typeof item === "string"))) report("permissions", key, `${key} must be a list of text, like ["${key === "network" ? "api.example.com" : key === "volumes" ? "tank/files" : "name"}"]`);
			}
			for (const key of FLAG_PERMISSIONS) {
				const value = parsed.permissions[key];
				if (value !== undefined && typeof value !== "boolean") report("permissions", key, `${key} must be true or false`);
			}
		}
	}
	if (parsed.settings !== undefined) {
		if (!isTable(parsed.settings)) report(null, "settings", "settings must be a table: [settings]");
		else for (const [key, raw] of Object.entries(parsed.settings)) {
			if (!isTable(raw) || typeof raw.type !== "string") {
				report("settings", key, `${key} must be a table with a type, like { type = "toggle" }`);
				continue;
			}
			const extras = SETTING_TYPES[raw.type];
			if (!extras) {
				report("settings", key, `type can be ${Object.keys(SETTING_TYPES).join(", ")}`);
				continue;
			}
			const extra = Object.keys(raw).find(name => name !== "type" && !extras.includes(name));
			if (extra) report("settings", key, `${extra} does not fit type ${raw.type} — use ${["type", ...extras].join(", ")}`);
			if (raw.type === "number" && !(typeof raw.min === "number" && typeof raw.max === "number" && typeof raw.default === "number" && raw.min <= raw.default && raw.default <= raw.max)) report("settings", key, "a number needs min ≤ default ≤ max");
			if (raw.type === "choice" && !(Array.isArray(raw.options) && raw.options.length > 0 && raw.options.every(item => typeof item === "string"))) report("settings", key, "options must be a list of text, like [\"fast\", \"slow\"]");
		}
	}
	if (parsed.ui !== undefined) {
		if (!isTable(parsed.ui)) report(null, "ui", "ui must be a table: [ui]");
		else {
			known(parsed.ui, UI_KEYS, "ui");
			if (parsed.ui.framework !== undefined && !UI_FRAMEWORKS.includes(parsed.ui.framework as typeof UI_FRAMEWORKS[number])) report("ui", "framework", "framework can be only react or vue");
			if (parsed.ui.output !== undefined && parsed.ui.build === undefined) report("ui", "output", "output works only together with build");
		}
	}
	return found;
}

const sectionAt = (text: string): string | null => {
	const headers = [...text.matchAll(/^\s*\[\s*([^\]]+?)\s*\]/gm)];
	return headers.length > 0 ? headers[headers.length - 1][1] : null;
}

const VALUES: Record<string, string[]> = { language: [...PROJECT_LANGUAGES], framework: [...UI_FRAMEWORKS], type: Object.keys(SETTING_TYPES) }

export const tomlCompletions = (docs: SdkDoc[], language: string): CompletionSource => context => {
	const line = context.state.doc.lineAt(context.pos);
	const before = line.text.slice(0, context.pos - line.from);
	const value = /\b(language|framework|type)\s*=\s*"(\w*)$/.exec(before);
	if (value) {
		return { from: context.pos - value[2].length, options: VALUES[value[1]].map(label => ({ label, type: "enum" })), validFor: /^\w*$/ }
	}
	const header = /^\s*\[(\w*)$/.exec(before);
	if (header) return { from: context.pos - header[1].length, options: SECTIONS.map(label => ({ label, type: "namespace" })), validFor: /^\w*$/ }
	const key = /^\s*(\w*)$/.exec(before);
	if (!key) return null;
	if (!key[1] && !context.explicit) return null;
	const section = sectionAt(context.state.doc.sliceString(0, line.from));
	const prefix = section === null ? "project" : section;
	const options = section === "settings"
		? []
		: docs.filter(doc => doc.module === "shelly.toml" && doc.name.startsWith(`${prefix}.`)).map(doc => ({
			label: doc.name.slice(prefix.length + 1),
			detail: doc.signature,
			info: pickLocalized(doc.summary, language),
			type: "property"
		}));
	return options.length > 0 ? { from: context.pos - key[1].length, options, validFor: /^\w*$/ } : null;
}