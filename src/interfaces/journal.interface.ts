import { Localized } from "@/interfaces/localized.interface";

export type JournalKind = "security" | "action" | "error" | "system";

export interface JournalEntry {
	id: number;
	at: number;
	kind: JournalKind;
	text: Localized;
	source: Localized;
	details: string | null;
}

export interface JournalPage {
	entries: JournalEntry[];
	hasMore: boolean;
}