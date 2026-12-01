import { Completion, CompletionContext, CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import { indentWithTab } from "@codemirror/commands";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { javascript, javascriptLanguage } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { vue } from "@codemirror/lang-vue";
import { Diagnostic, linter, lintGutter } from "@codemirror/lint";
import { HighlightStyle, indentUnit, LanguageDescription, syntaxHighlighting } from "@codemirror/language";
import { languages } from "@codemirror/language-data";
import { openSearchPanel, search } from "@codemirror/search";
import { unifiedMergeView } from "@codemirror/merge";
import { Compartment, EditorState, Extension, StateEffect, StateField } from "@codemirror/state";
import { Decoration, DecorationSet, EditorView, hoverTooltip, keymap, tooltips } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { basicSetup } from "codemirror";
import React, { useEffect, useRef } from "react";
import codeEditorStyles from "./code-editor.module.scss";
import { createSearchPanel, SHOW_REPLACE } from "./code-editor-search.part";
import { useLatest } from "@/hooks/latest.use";

const THEME = EditorView.theme({
	"&": { height: "100%", fontSize: "13px", color: "var(--code-color-text)", backgroundColor: "transparent" },
	"&.cm-focused": { outline: "none" },
	".cm-scroller": { fontFamily: "ui-monospace, \"SF Mono\", Menlo, Consolas, monospace", lineHeight: "1.6" },
	".cm-content": { padding: "var(--spacing-medium) 0", caretColor: "var(--base-color-text-primary)" },
	".cm-gutters": { color: "var(--base-color-text-secondary)", backgroundColor: "var(--base-color-bg-tertiary)", border: "none" },
	".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "rgba(var(--base-color-text-primary-rgb), 0.05)" },
	".cm-cursor": { borderLeftColor: "var(--base-color-text-primary)" },
	"&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "var(--code-color-selection)" },
	".cm-matchingBracket, &.cm-focused .cm-matchingBracket": { backgroundColor: "rgba(var(--base-color-text-primary-rgb), 0.14)" },
	".cm-tooltip": {
		overflow: "hidden",
		color: "var(--base-color-text-primary)",
		backgroundColor: "var(--base-color-bg-secondary)",
		border: "1px solid var(--base-color-border-light)",
		borderRadius: "12px",
		boxShadow: "0 12px 32px rgba(0, 0, 0, 0.16), 0 2px 6px rgba(0, 0, 0, 0.06)"
	},
	".cm-tooltip.cm-tooltip-autocomplete": { padding: "4px", overflow: "visible" },
	".cm-tooltip.cm-tooltip-autocomplete > ul": {
		minWidth: "260px",
		maxWidth: "min(520px, 70vw)",
		maxHeight: "264px",
		fontFamily: "ui-monospace, \"SF Mono\", Menlo, Consolas, monospace",
		fontSize: "12.5px",
		scrollbarWidth: "thin"
	},
	".cm-tooltip.cm-tooltip-autocomplete > ul > li": {
		display: "flex",
		gap: "8px",
		alignItems: "center",
		padding: "4px 8px 4px 4px",
		lineHeight: "20px",
		color: "var(--code-color-text)",
		borderRadius: "8px"
	},
	".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": {
		color: "var(--code-color-text)",
		backgroundColor: "rgba(var(--base-color-text-primary-rgb), 0.07)"
	},
	".cm-completionIcon": {
		display: "grid",
		flexShrink: "0",
		placeItems: "center",
		width: "20px",
		height: "20px",
		padding: "0",
		fontFamily: "inherit",
		fontSize: "11px",
		fontWeight: "700",
		lineHeight: "1",
		opacity: "1",
		borderRadius: "6px",
		color: "var(--code-color-comment)",
		backgroundColor: "color-mix(in srgb, var(--code-color-comment) 14%, transparent)"
	},
	".cm-completionIcon-function, .cm-completionIcon-method": {
		color: "var(--code-color-function)",
		backgroundColor: "color-mix(in srgb, var(--code-color-function) 14%, transparent)"
	},
	".cm-completionIcon-property": {
		color: "var(--code-color-property)",
		backgroundColor: "color-mix(in srgb, var(--code-color-property) 14%, transparent)"
	},
	".cm-completionIcon-variable, .cm-completionIcon-constant": {
		color: "var(--code-color-number)",
		backgroundColor: "color-mix(in srgb, var(--code-color-number) 14%, transparent)"
	},
	".cm-completionIcon-keyword": {
		color: "var(--code-color-keyword)",
		backgroundColor: "color-mix(in srgb, var(--code-color-keyword) 14%, transparent)"
	},
	".cm-completionIcon-class, .cm-completionIcon-type, .cm-completionIcon-interface, .cm-completionIcon-enum, .cm-completionIcon-namespace": {
		color: "var(--code-color-type)",
		backgroundColor: "color-mix(in srgb, var(--code-color-type) 14%, transparent)"
	},
	".cm-completionIcon-function:after, .cm-completionIcon-method:after": { content: "\"ƒ\"" },
	".cm-completionIcon-property:after": { content: "\"p\"" },
	".cm-completionIcon-variable:after": { content: "\"v\"" },
	".cm-completionIcon-constant:after": { content: "\"c\"" },
	".cm-completionIcon-keyword:after": { content: "\"k\"" },
	".cm-completionIcon-class:after": { content: "\"C\"" },
	".cm-completionIcon-type:after, .cm-completionIcon-interface:after": { content: "\"T\"" },
	".cm-completionIcon-enum:after": { content: "\"E\"" },
	".cm-completionIcon-namespace:after": { content: "\"N\"" },
	".cm-completionIcon-text:after": { content: "\"t\"" },
	".cm-completionLabel": { flexShrink: "0" },
	".cm-completionMatchedText": { fontWeight: "700", textDecoration: "none", color: "var(--code-color-function)" },
	".cm-completionDetail": {
		overflow: "hidden",
		marginLeft: "auto",
		paddingLeft: "16px",
		fontSize: "11.5px",
		fontStyle: "normal",
		color: "var(--base-color-text-muted)",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap"
	},
	".cm-tooltip.cm-completionInfo": {
		maxWidth: "320px",
		margin: "0 6px",
		padding: "10px 12px",
		fontFamily: "inherit",
		fontSize: "12px",
		lineHeight: "1.5",
		color: "var(--base-color-text-secondary)",
		whiteSpace: "normal"
	},
	".cm-changedLine, .cm-inlineChangedLine": { backgroundColor: "rgba(var(--base-color-success-rgb), 0.1) !important" },
	".cm-changedText": { background: "rgba(var(--base-color-success-rgb), 0.22) !important" },
	".cm-insertedLine": { textDecoration: "none" },
	".cm-deletedChunk": { display: "none" },
	".cm-changeGutter": { width: "3px", paddingLeft: "0" },
	".cm-changedLineGutter": { background: "var(--base-color-success) !important" },
	".cm-deletedLineGutter": { background: "var(--base-color-danger) !important" },
	".cm-tooltip.cm-tooltip-lint": { maxWidth: "min(460px, 80vw)", margin: "0", padding: "4px", listStyle: "none" },
	".cm-diagnostic, .cm-diagnostic-error, .cm-diagnostic-warning, .cm-diagnostic-info, .cm-diagnostic-hint": {
		"--diagnostic-color": "var(--code-color-invalid)",
		position: "relative",
		margin: "0",
		padding: "7px 12px 7px 36px",
		fontFamily: "inherit",
		fontSize: "12.5px",
		lineHeight: "1.55",
		color: "var(--base-color-text-primary)",
		whiteSpace: "pre-wrap",
		overflowWrap: "anywhere",
		border: "none",
		borderRadius: "8px"
	},
	".cm-diagnostic-warning": { "--diagnostic-color": "var(--code-color-meta)" },
	".cm-diagnostic-info, .cm-diagnostic-hint": { "--diagnostic-color": "var(--code-color-comment)" },
	".cm-diagnostic + .cm-diagnostic": { marginTop: "2px" },
	".cm-diagnostic::before": {
		content: "\"!\"",
		position: "absolute",
		top: "8px",
		left: "10px",
		display: "grid",
		placeItems: "center",
		width: "18px",
		height: "18px",
		fontSize: "11px",
		fontWeight: "800",
		lineHeight: "1",
		color: "var(--diagnostic-color)",
		backgroundColor: "color-mix(in srgb, var(--diagnostic-color) 16%, transparent)",
		borderRadius: "50%"
	},
	".cm-diagnostic-info::before, .cm-diagnostic-hint::before": { content: "\"i\"" },
	".cm-diagnosticText code": {
		padding: "1px 5px",
		fontFamily: "ui-monospace, \"SF Mono\", Menlo, Consolas, monospace",
		fontSize: "11.5px",
		color: "var(--code-color-text)",
		backgroundColor: "rgba(var(--base-color-text-primary-rgb), 0.07)",
		borderRadius: "5px"
	},
	".cm-diagnosticSource": {
		marginTop: "2px",
		fontSize: "11px",
		color: "var(--base-color-text-muted)",
		opacity: "1"
	},
	".cm-lintRange-error": { backgroundImage: "none", textDecoration: "underline wavy var(--code-color-invalid)", textDecorationSkipInk: "none", textUnderlineOffset: "3px" },
	".cm-lintRange-warning": { backgroundImage: "none", textDecoration: "underline wavy var(--code-color-meta)", textDecorationSkipInk: "none", textUnderlineOffset: "3px" },
	".cm-lintRange-active": { backgroundColor: "transparent" },
	".cm-gutter-lint .cm-gutterElement": { display: "flex", alignItems: "center", justifyContent: "center", padding: "0" },
	".cm-lint-marker, .cm-lint-marker-error, .cm-lint-marker-warning, .cm-lint-marker-info": {
		content: "normal",
		width: "7px",
		height: "7px",
		backgroundColor: "var(--code-color-invalid)",
		borderRadius: "50%"
	},
	".cm-lint-marker-warning": { backgroundColor: "var(--code-color-meta)" },
	".cm-lint-marker-info": { backgroundColor: "var(--code-color-comment)" },
	".cm-panels": { color: "var(--base-color-text-primary)", backgroundColor: "var(--base-color-bg-secondary)" },
	".cm-panels.cm-panels-top": { position: "absolute", top: "8px", right: "12px", left: "auto", zIndex: "20", backgroundColor: "transparent", border: "none" },
	".cm-panels.cm-panels-bottom": { borderTop: "1px solid var(--base-color-border-faint)" },
	".cm-searchMatch": { backgroundColor: "color-mix(in srgb, var(--code-color-meta) 22%, transparent)", outline: "none", borderRadius: "2px" },
	".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "color-mix(in srgb, var(--code-color-meta) 48%, transparent)" },
	".cm-selectionMatch": { backgroundColor: "rgba(var(--base-color-text-primary-rgb), 0.08)" }
});

const messageOf = (message: string): Node => {
	const dom = document.createElement("span");
	message.split(/'([^'\n]+)'/).forEach((part, index) => dom.append(index % 2 === 1 ? Object.assign(document.createElement("code"), { textContent: part }) : part));
	return dom;
}

const REVEAL_MS = 1400;
const REVEAL_LINE = Decoration.line({ class: "cm-revealedLine" });
const SET_REVEALED = StateEffect.define<number | null>();

const REVEALED = StateField.define<DecorationSet>({
	create: () => Decoration.none,
	update: (value, transaction) => {
		let next = value.map(transaction.changes);
		for (const effect of transaction.effects) {
			if (effect.is(SET_REVEALED)) next = effect.value === null ? Decoration.none : Decoration.set([REVEAL_LINE.range(effect.value)]);
		}
		return next;
	},
	provide: field => EditorView.decorations.from(field)
});

const REVEAL_THEME = EditorView.theme({
	"@keyframes cm-reveal": { from: { backgroundColor: "var(--code-color-selection)" }, to: { backgroundColor: "transparent" } },
	".cm-revealedLine": { animation: `cm-reveal ${REVEAL_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both` }
});

const DIFF_THEME = EditorView.theme({
	"&.cm-editor .cm-deletedChunk": { display: "block", padding: "0", backgroundColor: "rgba(var(--base-color-danger-rgb), 0.08)" },
	"& .cm-deletedChunk .cm-deletedLine, & .cm-deletedChunk del": { textDecoration: "none" },
	"& .cm-deletedChunk .cm-deletedLine": { padding: "0 2px 0 6px" },
	"& .cm-deletedChunk .cm-deletedText": { backgroundColor: "rgba(var(--base-color-danger-rgb), 0.22)" },
	"& .cm-deletedLineGutter": { background: "var(--base-color-danger) !important" },
	"& .cm-cursor": { display: "none" }
});

const HIGHLIGHT = syntaxHighlighting(HighlightStyle.define([
	{ tag: [tags.keyword, tags.operatorKeyword, tags.controlKeyword, tags.definitionKeyword, tags.moduleKeyword, tags.modifier, tags.self], color: "var(--code-color-keyword)" },
	{ tag: [tags.string, tags.special(tags.string), tags.attributeValue, tags.character, tags.inserted], color: "var(--code-color-string)" },
	{ tag: [tags.number, tags.bool, tags.null, tags.atom, tags.unit, tags.color], color: "var(--code-color-number)" },
	{ tag: [tags.comment, tags.lineComment, tags.blockComment, tags.docComment], color: "var(--code-color-comment)", fontStyle: "italic" },
	{ tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.function(tags.definition(tags.variableName))], color: "var(--code-color-function)" },
	{ tag: [tags.typeName, tags.className, tags.namespace, tags.standard(tags.typeName)], color: "var(--code-color-type)" },
	{ tag: [tags.propertyName, tags.definition(tags.propertyName), tags.labelName], color: "var(--code-color-property)" },
	{ tag: [tags.tagName, tags.angleBracket], color: "var(--code-color-tag)" },
	{ tag: [tags.attributeName], color: "var(--code-color-attribute)" },
	{ tag: [tags.meta, tags.annotation, tags.processingInstruction, tags.documentMeta], color: "var(--code-color-meta)" },
	{ tag: [tags.regexp, tags.escape, tags.special(tags.variableName)], color: "var(--code-color-regexp)" },
	{ tag: [tags.heading, tags.heading1, tags.heading2, tags.heading3], color: "var(--code-color-heading)", fontWeight: "700" },
	{ tag: [tags.link, tags.url], color: "var(--code-color-link)", textDecoration: "underline" },
	{ tag: tags.emphasis, fontStyle: "italic" },
	{ tag: tags.strong, fontWeight: "700" },
	{ tag: tags.strikethrough, textDecoration: "line-through" },
	{ tag: [tags.deleted, tags.invalid], color: "var(--code-color-invalid)" },
	{ tag: [tags.quote, tags.monospace], color: "var(--code-color-string)" },
	{ tag: [tags.contentSeparator, tags.list, tags.punctuation, tags.separator], color: "var(--base-color-text-secondary)" }
]));

const LANGUAGE = new Compartment();

export interface CodeEditorTypes {
	diagnostics: (content: string) => Promise<Diagnostic[]>;
	completions: (content: string, position: number) => Promise<{ isMember: boolean; options: { label: string; kind: string; sortText: string }[] } | null>;
	info: (content: string, position: number) => Promise<{ from: number; to: number; text: string; documentation: string } | null>;
}

const COMPLETION_TYPES: Record<string, string> = {
	method: "method",
	function: "function",
	"local function": "function",
	property: "property",
	getter: "property",
	setter: "property",
	var: "variable",
	let: "variable",
	"local var": "variable",
	parameter: "variable",
	const: "constant",
	class: "class",
	"local class": "class",
	interface: "interface",
	type: "type",
	enum: "enum",
	"enum member": "constant",
	module: "namespace",
	keyword: "keyword"
}

const typeCompletions = (types: CodeEditorTypes, context: CompletionContext): Promise<CompletionResult | null> | null => {
	const word = context.matchBefore(/[\w$]*$/);
	const isAfterDot = context.state.sliceDoc(Math.max(0, (word?.from ?? context.pos) - 1), word?.from ?? context.pos) === ".";
	if (!context.explicit && !isAfterDot && (!word || word.text.length === 0)) return null;
	return types.completions(context.state.doc.toString(), context.pos).then(found => {
		if (!found || found.options.length === 0) return null;
		const options: Completion[] = found.options.map(option => ({
			label: option.label,
			type: COMPLETION_TYPES[option.kind] ?? "text",
			boost: -Math.min(99, Number.parseInt(option.sortText, 10) || 0)
		}));
		return { from: word?.from ?? context.pos, options, validFor: /^[\w$]*$/ }
	});
}

export interface CodeEditorHover {
	title: string;
	text: string;
}

const language = (path: string): Extension => {
	if (/\.(ts|tsx|js|jsx|mjs)$/.test(path)) return javascript({ typescript: /\.tsx?$/.test(path), jsx: /x$/.test(path) });
	if (path.endsWith(".json")) return json();
	if (path.endsWith(".html")) return html();
	if (path.endsWith(".vue")) return vue();
	if (path.endsWith(".css")) return css();
	return [];
}

const lazyLanguage = (path: string): LanguageDescription | null => LanguageDescription.matchFilename(languages, path.split("/").pop() ?? path);

export const CodeEditorWidget: React.FC<{
	path: string;
	content: string;
	original?: string;
	revision: number;
	label: string;
	reveal?: { line: number; key: number } | null;
	completions?: CompletionSource;
	hover?: (text: string) => CodeEditorHover | null;
	types?: CodeEditorTypes;
	isReadOnly?: boolean;
	isWrapped?: boolean;
	onFormat?: (content: string) => Promise<string | null>;
	onChange?: (content: string) => void;
}> = ({ path, content, original, revision, label, reveal = null, completions, hover, types, isReadOnly = false, isWrapped = false, onFormat, onChange }) => {
	const containerRef = useRef<HTMLDivElement>(null);
	const viewRef = useRef<EditorView | null>(null);
	const revealedRef = useRef<number | null>(null);
	const statesRef = useRef(new Map<string, EditorState>());
	const openedRef = useRef<{ path: string; revision: number } | null>(null);
	const onChangeRef = useLatest(onChange);
	const completionsRef = useLatest(completions);
	const hoverRef = useLatest(hover);
	const onFormatRef = useLatest(onFormat);
	const typesRef = useLatest(types);

	useEffect(() => {
		const view = new EditorView({ parent: containerRef.current ?? undefined });
		viewRef.current = view;
		return () => {
			view.destroy();
			viewRef.current = null;
			openedRef.current = null;
			revealedRef.current = null;
			statesRef.current.clear();
		}
	}, []);

	useEffect(() => {
		const view = viewRef.current;
		if (!view) return;
		const opened = openedRef.current;
		if (opened && opened.revision !== revision) statesRef.current.clear();
		else if (opened) statesRef.current.set(opened.path, view.state);
		openedRef.current = { path, revision }
		const known = language(path);
		const lazy = Array.isArray(known) && known.length === 0 ? lazyLanguage(path) : null;
		const autocomplete: CompletionSource = async context => {
			const fromSdk = await completionsRef.current?.(context);
			if (fromSdk) return fromSdk;
			const typed = typesRef.current;
			return typed ? typeCompletions(typed, context) : null;
		}
		view.setState(statesRef.current.get(path) ?? EditorState.create({
			doc: content,
			extensions: [
				basicSetup,
				REVEALED,
				REVEAL_THEME,
				search({ top: true, createPanel: createSearchPanel }),
				keymap.of([indentWithTab, {
					key: "Mod-h",
					preventDefault: true,
					run: view => {
						openSearchPanel(view);
						view.dispatch({ effects: SHOW_REPLACE.of(null) });
						return true;
					}
				}, {
					key: "Shift-Alt-f",
					preventDefault: true,
					run: view => {
						const format = onFormatRef.current;
						if (!format) return false;
						const before = view.state.doc.toString();
						void format(before).then(after => {
							if (after === null || after === before || view.state.doc.toString() !== before) return;
							let start = 0;
							while (start < before.length && start < after.length && before[start] === after[start]) start++;
							let end = 0;
							while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++;
							view.dispatch({ changes: { from: start, to: before.length - end, insert: after.slice(start, after.length - end) }, userEvent: "format" });
						});
						return true;
					}
				}]),
				EditorState.tabSize.of(4),
				tooltips({ parent: document.body }),
				indentUnit.of("\t"),
				LANGUAGE.of(known),
				original === undefined ? [] : unifiedMergeView({ original, mergeControls: false, gutter: true }),
				isReadOnly ? [EditorState.readOnly.of(true), EditorView.editable.of(false), DIFF_THEME] : [],
				isWrapped ? EditorView.lineWrapping : [],
				javascriptLanguage.data.of({ autocomplete }),
				/\.(toml|pyi?)$/.test(path) ? EditorState.languageData.of(() => [{ autocomplete }]) : [],
				linter(async view => ((await typesRef.current?.diagnostics(view.state.doc.toString())) ?? []).map(item => ({ ...item, renderMessage: () => messageOf(item.message) })), { delay: 500 }),
				lintGutter(),
				hoverTooltip(async (view, position) => {
					const line = view.state.doc.lineAt(position);
					const before = /[\w.]*$/.exec(line.text.slice(0, position - line.from))?.[0] ?? "";
					const after = /^\w*/.exec(line.text.slice(position - line.from))?.[0] ?? "";
					const sdk = before || after ? hoverRef.current?.(before + after) : null;
					const typed = sdk ? null : await typesRef.current?.info(view.state.doc.toString(), position);
					const found = sdk ?? (typed ? { title: typed.text, text: typed.documentation } : null);
					if (!found) return null;
					return {
						pos: typed ? typed.from : position - before.length,
						end: typed ? typed.to : position + after.length,
						above: true,
						create: () => {
							const dom = document.createElement("div");
							dom.className = codeEditorStyles["code-editor-widget__hover"];
							dom.append(Object.assign(document.createElement("code"), { textContent: found.title }));
							if (found.text) dom.append(Object.assign(document.createElement("p"), { textContent: found.text }));
							return { dom }
						}
					}
				}),
				THEME,
				HIGHLIGHT,
				EditorView.contentAttributes.of({ "aria-label": label }),
				EditorView.updateListener.of(update => {
					if (update.docChanged) onChangeRef.current?.(update.state.doc.toString());
				})
			]
		}));
		const configured = LANGUAGE.get(view.state);
		if (!lazy || !Array.isArray(configured) || configured.length > 0) return;
		let isCurrent = true;
		void lazy.load().then(support => {
			if (isCurrent && viewRef.current === view && openedRef.current?.path === path) view.dispatch({ effects: LANGUAGE.reconfigure(support) });
		}).catch(() => undefined);
		return () => {
			isCurrent = false;
		}
	}, [path, revision]);

	useEffect(() => {
		const view = viewRef.current;
		if (!view || !reveal || revealedRef.current === reveal.key) return;
		revealedRef.current = reveal.key;
		const line = view.state.doc.line(Math.min(Math.max(1, reveal.line), view.state.doc.lines));
		view.dispatch({ selection: { anchor: line.from }, effects: [EditorView.scrollIntoView(line.from, { y: "center" }), SET_REVEALED.of(line.from)] });
		view.focus();
		const clear = () => {
			if (viewRef.current === view) view.dispatch({ effects: SET_REVEALED.of(null) });
		}
		const timer = setTimeout(clear, REVEAL_MS);
		return () => {
			clearTimeout(timer);
			clear();
		}
	}, [reveal?.key, path]);

	return (
		<div
			ref={containerRef}
			className={codeEditorStyles["code-editor-widget"]}
		/>
	);
}