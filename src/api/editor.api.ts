import { command } from "@/api/tauri.api";

export const editorApi = {
	open: (project: string): Promise<void> => command<void>("editor_open", { project }, async () => {
		window.open(`/editor/${project}`, "_blank");
	})
}