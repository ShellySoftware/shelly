import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { JournalEntry, JournalPage, JournalQuery } from "@/interfaces/journal.interface";
import { journalCloseShareMock, journalEndSessionMock, journalExportMock, journalMock, journalRelatedMock } from "@/mock/journal.mock";
import { queryString } from "@/utils/query-string.util";

const QUERY_LENGTH = 64;

const params = (query: JournalQuery) => ({
	kind: query.kind,
	query: query.query.trim().slice(0, QUERY_LENGTH),
	facet: query.filter?.facet ?? null,
	value: query.filter?.value ?? null
});

export const journalApi = {
	list: (query: JournalQuery): Promise<JournalPage> => previewOr(
		() => request<JournalPage>("GET", `/journal${queryString({ ...params(query), before: query.before })}`),
		() => journalMock(query)
	),
	export: (query: JournalQuery): Promise<JournalEntry[]> => previewOr(
		() => request<JournalEntry[]>("GET", `/journal/export${queryString(params(query))}`),
		() => journalExportMock(query),
		600
	),
	related: (id: number): Promise<JournalEntry[]> => previewOr(
		() => request<JournalEntry[]>("GET", `/journal/${id}/related`),
		() => journalRelatedMock(id)
	),
	closeShare: (share: number): Promise<void> => previewOr(
		() => request<void>("DELETE", `/files/shares/${share}`),
		() => journalCloseShareMock(share)
	),
	endSession: (session: string): Promise<void> => previewOr(
		() => request<void>("DELETE", `/sessions/${encodeURIComponent(session)}`),
		() => journalEndSessionMock(session)
	)
}