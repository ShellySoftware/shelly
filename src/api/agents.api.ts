import { call } from "@/api/http.api";
import { subscribe } from "@/api/tauri.api";

export type AgentKind = "claude" | "codex";
export type AgentState = "working" | "asking" | "done";

export interface Agent {
	key: string;
	agent: AgentKind;
	project: string | null;
	state: AgentState;
	tool: string | null;
	detail: string | null;
	startedAt: number;
	updatedAt: number;
}

export interface AgentHookup {
	isAvailable: boolean;
	isEnabled: boolean;
}

export interface AgentsState {
	claude: AgentHookup;
	codex: AgentHookup;
	hasSounds: boolean;
}

export const agentsApi = {
	list: () => call<Agent[]>("agents_list"),
	state: () => call<AgentsState>("agents_state"),
	set: (agent: AgentKind, isEnabled: boolean) => call<AgentsState>("agents_set", { agent, isEnabled }),
	setSounds: (isEnabled: boolean) => call<AgentsState>("agents_set_sounds", { isEnabled }),
	onChanged: (handler: (agents: Agent[]) => void): (() => void) => subscribe<Agent[]>("agents:changed", handler),
	onState: (handler: (state: AgentsState) => void): (() => void) => subscribe<AgentsState>("agents:state", handler)
}