import ts from "typescript";
import sdkTypes from "@/assets/sdk/index.d.ts?raw";
import { TypeRequest, TypeResponse } from "@/interfaces/typescript.interface";

const LIBS = import.meta.glob<string>(["/node_modules/typescript/lib/lib.es*.d.ts", "/node_modules/typescript/lib/lib.dom*.d.ts", "/node_modules/typescript/lib/lib.decorators*.d.ts", "/node_modules/typescript/lib/lib.d.ts"], { query: "?raw", import: "default", eager: true });
const PROJECT = "/project/";
const SHIMS = `declare module "*";
declare namespace JSX {
	interface IntrinsicElements {
		[name: string]: any;
	}
}`;
const IGNORED_CODES = new Set([2307, 2792, 7016, 7026, 2875, 1259, 1192]);
const COMPLETION_LIMIT = 150;

const virtual = new Map<string, string>([
	["/node_modules/@shelly/sdk/package.json", JSON.stringify({ name: "@shelly/sdk", types: "./index.d.ts" })],
	["/node_modules/@shelly/sdk/index.d.ts", sdkTypes],
	["/shims.d.ts", SHIMS]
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
const read = (path: string): string | undefined => files.get(path)?.text ?? virtual.get(path);

const service = ts.createLanguageService({
	getCompilationSettings: () => options,
	getScriptFileNames: () => [...files.keys()].filter(isCode).concat("/shims.d.ts"),
	getScriptVersion: path => String(files.get(path)?.version ?? 0),
	getScriptSnapshot: path => {
		const text = read(path);
		return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text);
	},
	getCurrentDirectory: () => PROJECT,
	getDefaultLibFileName: () => "/lib/lib.d.ts",
	fileExists: path => read(path) !== undefined,
	readFile: read,
	directoryExists: path => [...files.keys(), ...virtual.keys()].some(known => known.startsWith(path.endsWith("/") ? path : `${path}/`)),
	getDirectories: () => [],
	useCaseSensitiveFileNames: () => true
}, ts.createDocumentRegistry(true, PROJECT));

const setFile = (path: string, text: string) => {
	const full = PROJECT + path;
	const known = files.get(full);
	if (known?.text === text) return;
	files.set(full, { text, version: (known?.version ?? 0) + 1 });
}

const flatten = (message: string | ts.DiagnosticMessageChain): string => ts.flattenDiagnosticMessageText(message, "\n");

const handle = (request: TypeRequest): TypeResponse["result"] => {
	if (request.kind === "sync") {
		const wanted = new Set(Object.keys(request.files).map(path => PROJECT + path));
		for (const path of [...files.keys()]) if (!wanted.has(path)) files.delete(path);
		for (const [path, text] of Object.entries(request.files)) setFile(path, text);
		return null;
	}
	setFile(request.path, request.text);
	const full = PROJECT + request.path;
	if (!isCode(request.path)) return null;
	if (request.kind === "diagnostics") {
		const isTyped = /\.(ts|tsx|mts|cts)$/.test(request.path);
		const found = [...service.getSyntacticDiagnostics(full), ...(isTyped ? service.getSemanticDiagnostics(full) : [])];
		return found.filter(item => !IGNORED_CODES.has(item.code) && item.start !== undefined).map(item => ({
			from: item.start ?? 0,
			to: (item.start ?? 0) + (item.length ?? 0),
			message: flatten(item.messageText),
			severity: item.category === ts.DiagnosticCategory.Error ? "error" : item.category === ts.DiagnosticCategory.Warning ? "warning" : "info"
		}));
	}
	if (request.kind === "completions") {
		const found = service.getCompletionsAtPosition(full, request.position, { includeCompletionsForModuleExports: false, includeCompletionsWithInsertText: true });
		if (!found) return null;
		return {
			isMember: found.isMemberCompletion,
			options: found.entries.filter(entry => entry.kind !== ts.ScriptElementKind.warning).slice(0, COMPLETION_LIMIT).map(entry => ({ label: entry.name, kind: entry.kind, sortText: entry.sortText }))
		};
	}
	const info = service.getQuickInfoAtPosition(full, request.position);
	if (!info) return null;
	return {
		from: info.textSpan.start,
		to: info.textSpan.start + info.textSpan.length,
		text: ts.displayPartsToString(info.displayParts),
		documentation: ts.displayPartsToString(info.documentation)
	};
}

self.onmessage = (event: MessageEvent<{ id: number; request: TypeRequest }>) => {
	const { id, request } = event.data;
	try {
		self.postMessage({ id, result: handle(request) } satisfies TypeResponse);
	} catch {
		self.postMessage({ id, result: null } satisfies TypeResponse);
	}
}