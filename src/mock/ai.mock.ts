import { AiConnection, AiConnectionKind, AiProvider, AiReply } from "@/interfaces/ai.interface";
import { ProjectFile } from "@/interfaces/projects.interface";

let connection: AiConnection | null = null;

export const aiConnectionMock = (): AiConnection | null => connection;

const KEY_PREFIXES: Record<AiProvider, RegExp> = {
	claude: /^sk-ant-/,
	codex: /^sk-(?!ant-)/
}

export const aiConnectMock = (provider: AiProvider, kind: AiConnectionKind, key: string): AiConnection => {
	if (kind === "api-key" && !KEY_PREFIXES[provider].test(key.trim())) throw { status: 400, code: "ai-key-rejected", details: {} };
	connection = { provider, kind, label: kind === "subscription" ? "owner@example.com" : `${key.trim().slice(0, 6)}…${key.trim().slice(-4)}` }
	return connection;
}

export const aiDisconnectMock = (): void => {
	connection = null;
}

export const aiAskMock = (prompt: string, files: ProjectFile[]): AiReply => {
	const main = files.find(file => file.path === "src/main.ts");
	if (/\?\s*$/.test(prompt.trim()) || !main) {
		return {
			text: {
				en: `This project has ${files.length} files. The paths are declared in src/main.ts with http.get and http.post; whether a path is public is switched in the API tab, not in the code.`,
				ru: `В проекте ${files.length} файлов. Пути объявлены в src/main.ts через http.get и http.post; публичный путь или нет — переключается во вкладке «API», а не в коде.`
			},
			changes: []
		}
	}
	return {
		text: {
			en: "Added the /health path to src/main.ts: it answers { ok: true } and stays private until you make it public. The change is in the draft — check it and deploy.",
			ru: "Добавил в src/main.ts путь /health: он отвечает { ok: true } и остаётся приватным, пока вы не сделаете его публичным. Правка в черновике — проверьте и выложите."
		},
		changes: [{ path: main.path, content: `${main.content.replace(/\s+$/, "")}\n\nhttp.get("/health", async () => ({ ok: true }));` }]
	}
}