import { mocked } from "@/api/mock.api";
import { JournalKind, JournalPage } from "@/interfaces/journal.interface";
import { journalMock } from "@/mock/journal.mock";

export const journalApi = {
	list: (kind: JournalKind | null, query: string, before: number | null): Promise<JournalPage> => mocked(() => journalMock(kind, query, before))
}