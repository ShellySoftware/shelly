import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { ProjectFile } from "@/interfaces/projects.interface";
import { TerminalResult } from "@/interfaces/terminal.interface";
import { terminalRunMock } from "@/mock/terminal.mock";

const at = (project: string): string => `/projects/${encodeURIComponent(project)}/terminal`;

export const terminalApi = {
	run: (project: string, runId: string, command: string, files: ProjectFile[]): Promise<TerminalResult> => previewOr(
		() => request<TerminalResult>("POST", at(project), { runId, command }),
		() => ({ exitCode: 0, isTimedOut: false, isStopped: false, isTruncated: false, filesChanged: false, lines: terminalRunMock(command, files) }),
		600
	),
	input: (project: string, runId: string, text: string, isEnd = false): Promise<void> => previewOr(() => request<void>("POST", `${at(project)}/${runId}/input`, isEnd ? { text, isEnd } : { text }), () => undefined),
	stop: (project: string, runId: string): Promise<void> => previewOr(() => request<void>("POST", `${at(project)}/${runId}/stop`), () => undefined)
}