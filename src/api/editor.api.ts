import { command } from "@/api/tauri.api";

export interface EditorPlace {
	file: string;
	line: number;
}

export const editorApi = {
	open: (project: string, place?: EditorPlace): Promise<void> => command<void>("editor_open", { project, file: place?.file ?? null, line: place?.line ?? null, ask: null }, async () => {
		window.open(`/editor/${project}${place ? `?${new URLSearchParams({ file: place.file, line: String(place.line) })}` : ""}`, "_blank");
	}),
	ask: (project: string, prompt: string): Promise<void> => command<void>("editor_open", { project, file: null, line: null, ask: prompt }, async () => {
		window.open(`/editor/${project}?${new URLSearchParams({ ask: prompt })}`, "_blank");
	})
}