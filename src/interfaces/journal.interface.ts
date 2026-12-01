import { Localized } from "@/interfaces/localized.interface";

export type JournalKind = "security" | "action" | "error" | "system";

export type JournalAlert = "new-ip" | "new-device" | "many-failures";

export type JournalFacet = "project" | "device" | "ip" | "volume";

export interface JournalContext {
	device?: string;
	ip?: string;
	project?: string;
	volume?: string;
	path?: string;
	remote?: string;
	pool?: string;
	disk?: string;
	domain?: string;
	from?: string;
	to?: string;
	files?: number;
	bytes?: number;
	count?: number;
	error?: string;
	message?: string;
	log?: string[];
	share?: number;
	until?: number;
	session?: string;
	alerts?: JournalAlert[];
}

export interface JournalShare {
	status: "active" | "expired" | "closed";
	url: string | null;
	until: number;
	opens: number;
	lastOpenedAt: number | null;
}

export interface JournalEntry {
	id: number;
	at: number;
	kind: JournalKind;
	event?: string;
	text: Localized;
	source: Localized;
	details: string | null;
	context?: JournalContext | null;
	share?: JournalShare | null;
	isSessionActive?: boolean | null;
	isFailed: boolean;
}

export interface JournalPage {
	entries: JournalEntry[];
	hasMore: boolean;
}

export interface JournalFilter {
	facet: JournalFacet;
	value: string;
}

export interface JournalQuery {
	kind: JournalKind | null;
	query: string;
	filter: JournalFilter | null;
	before: number | null;
}