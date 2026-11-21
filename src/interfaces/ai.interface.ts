import { Localized } from "@/interfaces/localized.interface";
import { ProjectFileChange } from "@/interfaces/projects.interface";

export type AiConnectionKind = "subscription" | "api-key";

export interface AiConnection {
	kind: AiConnectionKind;
	label: string;
}

export interface AiReply {
	text: Localized;
	changes: ProjectFileChange[];
}

export interface AiMessage {
	id: number;
	author: "owner" | "ai";
	text: string;
	changed: string[];
}