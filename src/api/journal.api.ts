import { request } from "@/api/http.api";
import { JournalKind, JournalPage } from "@/interfaces/journal.interface";
import { queryString } from "@/utils/query-string.util";

const QUERY_LENGTH = 64;

export const journalApi = {
	list: (kind: JournalKind | null, query: string, before: number | null): Promise<JournalPage> => (
		request<JournalPage>("GET", `/journal${queryString({ kind, query: query.trim().slice(0, QUERY_LENGTH), before })}`)
	)
}