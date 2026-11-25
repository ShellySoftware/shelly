import { mocked } from "@/api/mock.api";
import { AiConnection, AiConnectionKind, AiProvider, AiReply } from "@/interfaces/ai.interface";
import { ProjectFile } from "@/interfaces/projects.interface";
import { aiAskMock, aiConnectMock, aiConnectionMock, aiDisconnectMock } from "@/mock/ai.mock";

export const aiApi = {
	connection: (): Promise<AiConnection | null> => mocked(() => aiConnectionMock()),
	connect: (provider: AiProvider, kind: AiConnectionKind, key: string): Promise<AiConnection> => mocked(() => aiConnectMock(provider, kind, key), 900),
	disconnect: (): Promise<void> => mocked(() => aiDisconnectMock(), 500),
	ask: (_project: string, prompt: string, files: ProjectFile[]): Promise<AiReply> => mocked(() => aiAskMock(prompt, files), 1400)
}