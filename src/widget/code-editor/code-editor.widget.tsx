import { CompletionSource } from "@codemirror/autocomplete";
import { indentWithTab } from "@codemirror/commands";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { javascript, javascriptLanguage } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { vue } from "@codemirror/lang-vue";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { unifiedMergeView } from "@codemirror/merge";
import { EditorState, Extension } from "@codemirror/state";
import { EditorView, hoverTooltip, keymap } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { basicSetup } from "codemirror";
import React, { useEffect, useRef } from "react";
import codeEditorStyles from "./code-editor.module.scss";
import { useLatest } from "@/hooks/latest.use";

const THEME = EditorView.theme({
	"&": { height: "100%", fontSize: "13px", color: "var(--base-color-text-primary)", backgroundColor: "transparent" },
	"&.cm-focused": { outline: "none" },
	".cm-scroller": { fontFamily: "ui-monospace, \"SF Mono\", Menlo, Consolas, monospace", lineHeight: "1.6" },
	".cm-content": { padding: "var(--spacing-medium) 0", caretColor: "var(--base-color-text-primary)" },
	".cm-gutters": { color: "var(--base-color-text-secondary)", backgroundColor: "transparent", border: "none" },
	".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "rgba(var(--base-color-text-primary-rgb), 0.05)" },
	".cm-cursor": { borderLeftColor: "var(--base-color-text-primary)" },
	"&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "rgba(var(--base-color-accent-rgb), 0.22)" },
	".cm-matchingBracket, &.cm-focused .cm-matchingBracket": { backgroundColor: "rgba(var(--base-color-text-primary-rgb), 0.14)" },
	".cm-tooltip": {
		overflow: "hidden",
		color: "var(--base-color-text-primary)",
		backgroundColor: "var(--base-color-bg-secondary)",
		border: "1px solid var(--base-color-border-light)",
		borderRadius: "10px"
	},
	".cm-tooltip-autocomplete > ul > li": { padding: "var(--spacing-extra-small) var(--spacing-small)" },
	".cm-tooltip-autocomplete > ul > li[aria-selected]": { color: "var(--base-color-text-primary)", backgroundColor: "var(--base-color-bg-tertiary-hover)" },
	".cm-completionDetail": { color: "var(--base-color-text-secondary)", fontStyle: "normal" },
	".cm-changedLine, .cm-inlineChangedLine": { backgroundColor: "rgba(var(--base-color-success-rgb), 0.1) !important" },
	".cm-changedText": { background: "rgba(var(--base-color-success-rgb), 0.22) !important" },
	".cm-insertedLine": { textDecoration: "none" },
	".cm-deletedChunk": { display: "none" },
	".cm-changeGutter": { width: "3px", paddingLeft: "0" },
	".cm-changedLineGutter": { background: "var(--base-color-success) !important" },
	".cm-deletedLineGutter": { background: "var(--base-color-danger) !important" },
	".cm-panels": { color: "var(--base-color-text-primary)", backgroundColor: "var(--base-color-bg-secondary)" }
});

const HIGHLIGHT = syntaxHighlighting(HighlightStyle.define([
	{ tag: [tags.keyword, tags.operatorKeyword, tags.modifier, tags.tagName], color: "var(--base-color-accent)" },
	{ tag: [tags.string, tags.special(tags.string), tags.attributeValue], color: "var(--base-color-success)" },
	{ tag: [tags.number, tags.bool, tags.null, tags.atom], color: "var(--base-color-warning)" },
	{ tag: [tags.comment, tags.meta], color: "var(--base-color-text-secondary)", fontStyle: "italic" },
	{ tag: [tags.propertyName, tags.attributeName], color: "var(--base-color-text-primary)" }
]));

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

export const CodeEditorWidget: React.FC<{
	path: string;
	content: string;
	original?: string;
	revision: number;
	label: string;
	reveal?: { line: number; key: number } | null;
	completions?: CompletionSource;
	hover?: (text: string) => CodeEditorHover | null;
	onChange: (content: string) => void;
}> = ({ path, content, original, revision, label, reveal = null, completions, hover, onChange }) => {
	const containerRef = useRef<HTMLDivElement>(null);
	const viewRef = useRef<EditorView | null>(null);
	const statesRef = useRef(new Map<string, EditorState>());
	const openedRef = useRef<{ path: string; revision: number } | null>(null);
	const onChangeRef = useLatest(onChange);
	const completionsRef = useLatest(completions);
	const hoverRef = useLatest(hover);

	useEffect(() => {
		const view = new EditorView({ parent: containerRef.current ?? undefined });
		viewRef.current = view;
		return () => {
			view.destroy();
			viewRef.current = null;
			openedRef.current = null;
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
		view.setState(statesRef.current.get(path) ?? EditorState.create({
			doc: content,
			extensions: [
				basicSetup,
				keymap.of([indentWithTab]),
				EditorState.tabSize.of(4),
				indentUnit.of("\t"),
				language(path),
				original === undefined ? [] : unifiedMergeView({ original, mergeControls: false, gutter: true }),
				javascriptLanguage.data.of({ autocomplete: (context => completionsRef.current?.(context) ?? null) satisfies CompletionSource }),
				hoverTooltip((view, position) => {
					const line = view.state.doc.lineAt(position);
					const before = /[\w.]*$/.exec(line.text.slice(0, position - line.from))?.[0] ?? "";
					const after = /^\w*/.exec(line.text.slice(position - line.from))?.[0] ?? "";
					const found = before || after ? hoverRef.current?.(before + after) : null;
					if (!found) return null;
					return {
						pos: position - before.length,
						end: position + after.length,
						above: true,
						create: () => {
							const dom = document.createElement("div");
							dom.className = codeEditorStyles["code-editor-widget__hover"];
							dom.append(Object.assign(document.createElement("code"), { textContent: found.title }), Object.assign(document.createElement("p"), { textContent: found.text }));
							return { dom }
						}
					}
				}),
				THEME,
				HIGHLIGHT,
				EditorView.contentAttributes.of({ "aria-label": label }),
				EditorView.updateListener.of(update => {
					if (update.docChanged) onChangeRef.current(update.state.doc.toString());
				})
			]
		}));
	}, [path, revision]);

	useEffect(() => {
		const view = viewRef.current;
		if (!view || !reveal) return;
		const line = view.state.doc.line(Math.min(Math.max(1, reveal.line), view.state.doc.lines));
		view.dispatch({ selection: { anchor: line.from, head: line.to }, effects: EditorView.scrollIntoView(line.from, { y: "center" }) });
		view.focus();
	}, [reveal?.key, path]);

	return (
		<div
			ref={containerRef}
			className={codeEditorStyles["code-editor-widget"]}
		/>
	);
}