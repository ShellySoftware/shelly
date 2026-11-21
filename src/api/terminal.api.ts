import { mocked } from "@/api/mock.api";
import { ProjectFile } from "@/interfaces/projects.interface";
import { TerminalLine } from "@/interfaces/terminal.interface";
import { terminalRunMock } from "@/mock/terminal.mock";

export const terminalApi = {
	run: (_project: string, command: string, files: ProjectFile[]): Promise<TerminalLine[]> => mocked(() => terminalRunMock(command, files), 600)
}