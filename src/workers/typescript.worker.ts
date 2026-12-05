import ts from "typescript";
import sdkTypes from "@shelly-sdk/typescript/index.d.ts?raw";
import { TypeDiagnostic, TypeProblem, TypeRequest, TypeResponse } from "@/interfaces/typescript.interface";

const LIBS = import.meta.glob<string>(["/node_modules/typescript/lib/lib.es*.d.ts", "/node_modules/typescript/lib/lib.dom*.d.ts", "/node_modules/typescript/lib/lib.decorators*.d.ts", "/node_modules/typescript/lib/lib.d.ts"], { query: "?raw", import: "default", eager: true });
const PROJECT = "/project/";
const SHIMS_PATH = "/shims.d.ts";
const SHIMS = `declare module "*";
declare namespace JSX {
	interface IntrinsicElements {
		[name: string]: any;
	}
}
interface ImportMeta {
	readonly env: Record<string, any>;
	readonly hot?: any;
	glob?: any;
}
declare var process: any;
declare var Buffer: any;
type Buffer = any;
declare namespace NodeJS {
	type Timeout = any;
	type Timer = any;
	type ProcessEnv = Record<string, string | undefined>;
}
declare var global: any;
declare var __dirname: string;
declare var __filename: string;
declare function require(name: string): any;`;
const IGNORED_CODES = new Set([2307, 2792, 7016, 7026, 2875, 1259, 1192, 2347]);
const UNTYPED_CODES = new Set([2709]);
const SHIM_MEMBER = /^Namespace '"\*"' has no exported member/;
const NODE_TIMER = /^Property '(ref|unref|hasRef|refresh)' does not exist on type 'number'/;
const CONFIG_NAMES = ["tsconfig.json", "tsconfig.app.json", "jsconfig.json"];
const COMPLETION_LIMIT = 150;
const PROBLEM_LIMIT = 1000;

const virtual = new Map<string, string>([
	["/node_modules/@shelly/sdk/package.json", JSON.stringify({ name: "@shelly/sdk", types: "./index.d.ts" })],
	["/node_modules/@shelly/sdk/index.d.ts", sdkTypes],
	[SHIMS_PATH, SHIMS]
]);
for (const [path, text] of Object.entries(LIBS)) virtual.set(`/lib/${path.split("/").pop()}`, text);

const files = new Map<string, { text: string; version: number }>();

const options: ts.CompilerOptions = {
	target: ts.ScriptTarget.ES2022,
	module: ts.ModuleKind.ESNext,
	moduleResolution: ts.ModuleResolutionKind.Bundler,
	jsx: ts.JsxEmit.ReactJSX,
	lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
	strict: true,
	noImplicitAny: false,
	allowJs: true,
	checkJs: false,
	skipLibCheck: true,
	noEmit: true,
	esModuleInterop: true,
	resolveJsonModule: true,
	allowImportingTsExtensions: true,
	types: []
}

const isCode = (path: string): boolean => /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/.test(path);
const isConfig = (path: string): boolean => CONFIG_NAMES.includes(path.slice(path.lastIndexOf("/") + 1));
const read = (path: string): string | undefined => files.get(path)?.text ?? virtual.get(path);
const directoryExists = (path: string): boolean => [...files.keys(), ...virtual.keys()].some(known => known.startsWith(path.endsWith("/") ? path : `${path}/`));
const resolutionHost: ts.ModuleResolutionHost = { fileExists: path => read(path) !== undefined, readFile: read, directoryExists }

const joinPath = (directory: string, relative: string): string => {
	const parts: string[] = [];
	for (const part of `${directory}/${relative}`.split("/")) {
		if (part === "..") parts.pop();
		else if (part && part !== ".") parts.push(part);
	}
	return `/${parts.join("/")}`;
}

type ConfigPaths = { baseUrl: string; paths: ts.MapLike<string[]> }
type ConfigLayer = { baseUrl?: string; paths?: ts.MapLike<string[]>; pathsBase?: string }

const layerOf = (config: string, depth: number): ConfigLayer => {
	const text = read(config);
	if (text === undefined || depth > 3) return {}
	const parsed = ts.parseConfigFileTextToJson(config, text).config as { extends?: unknown; compilerOptions?: { baseUrl?: unknown; paths?: unknown } } | undefined;
	const directory = config.slice(0, config.lastIndexOf("/"));
	const parents = (Array.isArray(parsed?.extends) ? parsed.extends : [parsed?.extends])
		.filter((item): item is string => typeof item === "string" && item.startsWith("."))
		.map(item => layerOf(joinPath(directory, item.endsWith(".json") ? item : `${item}.json`), depth + 1));
	const merged = parents.reduce<ConfigLayer>((result, parent) => ({ ...result, ...parent }), {});
	const own = parsed?.compilerOptions;
	if (typeof own?.baseUrl === "string") merged.baseUrl = joinPath(directory, own.baseUrl);
	if (typeof own?.paths === "object" && own.paths !== null) {
		merged.paths = own.paths as ts.MapLike<string[]>;
		merged.pathsBase = directory;
	}
	return merged;
}

const pathsOf = (config: string): ConfigPaths | null => {
	if (read(config) === undefined) return null;
	const layer = layerOf(config, 0);
	const baseUrl = layer.baseUrl ?? (layer.paths ? joinPath(layer.pathsBase ?? "", ".") : undefined);
	return baseUrl ? { baseUrl, paths: layer.paths ?? {} } : null;
}

const folderOptions = new Map<string, ts.CompilerOptions>();

const optionsFor = (containingFile: string): ts.CompilerOptions => {
	const folder = containingFile.slice(0, containingFile.lastIndexOf("/"));
	const known = folderOptions.get(folder);
	if (known) return known;
	let found: ConfigPaths | null = null;
	for (let directory = folder; !found && directory.length >= PROJECT.length - 1; directory = directory.slice(0, directory.lastIndexOf("/"))) {
		for (const name of CONFIG_NAMES) {
			found = pathsOf(`${directory}/${name}`);
			if (found) break;
		}
	}
	const own = found ? { ...options, baseUrl: found.baseUrl, paths: found.paths } : options;
	folderOptions.set(folder, own);
	return own;
}

const registry = ts.createDocumentRegistry(true, PROJECT);

const createService = (): ts.LanguageService => ts.createLanguageService({
	getCompilationSettings: () => options,
	getScriptFileNames: () => [...files.keys()].filter(isCode).concat(SHIMS_PATH),
	getScriptVersion: path => String(files.get(path)?.version ?? 0),
	getScriptSnapshot: path => {
		const text = read(path);
		return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text);
	},
	getCurrentDirectory: () => PROJECT,
	getDefaultLibFileName: () => "/lib/lib.d.ts",
	fileExists: path => read(path) !== undefined,
	readFile: read,
	directoryExists,
	getDirectories: () => [],
	useCaseSensitiveFileNames: () => true,
	resolveModuleNameLiterals: (literals, containingFile) => {
		const own = optionsFor(containingFile);
		return literals.map(literal => ts.resolveModuleName(literal.text, containingFile, own, resolutionHost));
	}
}, registry);

let service = createService();
let isConfigStale = false;

const freshService = (): ts.LanguageService => {
	if (!isConfigStale) return service;
	isConfigStale = false;
	folderOptions.clear();
	service.dispose();
	service = createService();
	return service;
}

const setFile = (path: string, text: string) => {
	const full = PROJECT + path;
	const known = files.get(full);
	if (known?.text === text) return;
	files.set(full, { text, version: (known?.version ?? 0) + 1 });
	if (isConfig(full)) isConfigStale = true;
}

const removeFile = (full: string) => {
	files.delete(full);
	if (isConfig(full)) isConfigStale = true;
}

const flatten = (message: string | ts.DiagnosticMessageChain): string => ts.flattenDiagnosticMessageText(message, "\n");
const isTyped = (path: string): boolean => /\.(ts|tsx|mts|cts)$/.test(path);
const severityOf = (category: ts.DiagnosticCategory): TypeDiagnostic["severity"] => (
	category === ts.DiagnosticCategory.Error ? "error" : category === ts.DiagnosticCategory.Warning ? "warning" : "info"
);

const untypedNames = (source: ts.SourceFile, checker: ts.TypeChecker): Set<string> => {
	const names = new Set<string>();
	for (const statement of source.statements) {
		if (!ts.isImportDeclaration(statement) || !statement.importClause) continue;
		const target = checker.getSymbolAtLocation(statement.moduleSpecifier);
		const isUntyped = !target || target.declarations?.some(declaration => declaration.getSourceFile().fileName === SHIMS_PATH);
		if (!isUntyped) continue;
		const clause = statement.importClause;
		if (clause.name) names.add(clause.name.text);
		if (clause.namedBindings && ts.isNamespaceImport(clause.namedBindings)) names.add(clause.namedBindings.name.text);
		if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) for (const element of clause.namedBindings.elements) names.add(element.name.text);
	}
	return names;
}

const diagnosticsOf = (full: string): ts.Diagnostic[] => {
	const current = freshService();
	const found = [...current.getSyntacticDiagnostics(full), ...(isTyped(full) ? current.getSemanticDiagnostics(full) : [])]
		.filter(item => !IGNORED_CODES.has(item.code) && item.start !== undefined && !NODE_TIMER.test(flatten(item.messageText)) && !SHIM_MEMBER.test(flatten(item.messageText)));
	if (!found.some(item => UNTYPED_CODES.has(item.code))) return found;
	const program = current.getProgram();
	const source = program?.getSourceFile(full);
	if (!program || !source) return found;
	const untyped = untypedNames(source, program.getTypeChecker());
	return found.filter(item => {
		if (!UNTYPED_CODES.has(item.code)) return true;
		const head = /^[A-Za-z_$][\w$]*/.exec(source.text.slice(item.start ?? 0, (item.start ?? 0) + (item.length ?? 0)))?.[0];
		return !head || !untyped.has(head);
	});
}

const problems = (): TypeProblem[] => {
	const found: TypeProblem[] = [];
	for (const full of [...files.keys()].filter(isCode).sort()) {
		for (const item of diagnosticsOf(full)) {
			const place = item.file?.getLineAndCharacterOfPosition(item.start ?? 0) ?? { line: 0, character: 0 }
			found.push({ path: full.slice(PROJECT.length), line: place.line + 1, column: place.character + 1, message: flatten(item.messageText), code: item.code, severity: severityOf(item.category) });
			if (found.length >= PROBLEM_LIMIT) return found;
		}
	}
	return found;
}

const handle = (request: TypeRequest): TypeResponse["result"] => {
	if (request.kind === "sync") {
		const wanted = new Set(Object.keys(request.files).map(path => PROJECT + path));
		for (const path of [...files.keys()]) if (!wanted.has(path)) removeFile(path);
		for (const [path, text] of Object.entries(request.files)) setFile(path, text);
		return null;
	}
	if (request.kind === "problems") return problems();
	setFile(request.path, request.text);
	const full = PROJECT + request.path;
	if (!isCode(request.path)) return null;
	if (request.kind === "diagnostics") {
		return diagnosticsOf(full).map(item => ({
			from: item.start ?? 0,
			to: (item.start ?? 0) + (item.length ?? 0),
			message: flatten(item.messageText),
			code: item.code,
			severity: severityOf(item.category)
		}));
	}
	if (request.kind === "completions") {
		const found = freshService().getCompletionsAtPosition(full, request.position, { includeCompletionsForModuleExports: false, includeCompletionsWithInsertText: true });
		if (!found) return null;
		return {
			isMember: found.isMemberCompletion,
			options: found.entries.filter(entry => entry.kind !== ts.ScriptElementKind.warning).slice(0, COMPLETION_LIMIT).map(entry => ({ label: entry.name, kind: entry.kind, sortText: entry.sortText }))
		}
	}
	const info = freshService().getQuickInfoAtPosition(full, request.position);
	if (!info) return null;
	return {
		from: info.textSpan.start,
		to: info.textSpan.start + info.textSpan.length,
		text: ts.displayPartsToString(info.displayParts),
		documentation: ts.displayPartsToString(info.documentation)
	}
}

self.onmessage = (event: MessageEvent<{ id: number; request: TypeRequest }>) => {
	const { id, request } = event.data;
	try {
		self.postMessage({ id, result: handle(request) } satisfies TypeResponse);
	} catch {
		self.postMessage({ id, result: null } satisfies TypeResponse);
	}
}