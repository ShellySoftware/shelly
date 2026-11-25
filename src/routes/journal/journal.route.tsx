import React, { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import journalStyles from "./journal.module.scss";
import { useCachedState } from "@/hooks/cached-state.use";
import { useLatest } from "@/hooks/latest.use";
import { useRealtimeEvent } from "@/hooks/realtime/realtime-event.use";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { useRevealOnce } from "@/hooks/reveal.use";
import { journalApi } from "@/api/journal.api";
import { JournalEntry, JournalKind } from "@/interfaces/journal.interface";
import { Journal } from "@/routes/journal/journal.parts";
import { ButtonWidget, CardWidget, CrossfadeWidget, InputSearchWidget, NoticeWidget, RevealWidget, SegmentedControlWidget, SkeletonRevealWidget, StyledTextWidget } from "@/widget";

type Filter = "all" | JournalKind;

const FILTERS: Filter[] = ["all", "security", "action", "error", "system"];

export const JournalRoute: React.FC = () => {
	const { t } = useTranslation();
	const [entries, setEntries] = useCachedState<JournalEntry[]>("journal");
	const [hasMore, setHasMore] = useState(false);
	const [filter, setFilter] = useState<Filter>("all");
	const [shownFilter, setShownFilter] = useState<Filter>("all");
	const [fresh, setFresh] = useState<Set<number>>(() => new Set());
	const [query, setQuery] = useState("");
	const [isLoadingMore, setIsLoadingMore] = useState(false);
	const requestRef = useRef(0);
	const fetchPage = useCallback(async (kind: Filter, text: string) => {
		const request = ++requestRef.current;
		const page = await journalApi.list(kind === "all" ? null : kind, text, null);
		if (request !== requestRef.current) return;
		setEntries(page.entries);
		setHasMore(page.hasMore);
		setShownFilter(kind);
		setFresh(new Set());
	}, []);
	const load = useCallback(() => fetchPage("all", ""), [fetchPage]);
	const { status } = useRealtimeNode("journal", load);
	const isReady = status === "ready";
	const isRevealed = useRevealOnce("section", "journal", !!entries);
	const latestRef = useLatest({ filter, query, entries });
	const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	const refresh = async () => {
		const { filter: kind, query: text } = latestRef.current;
		const request = ++requestRef.current;
		const page = await journalApi.list(kind === "all" ? null : kind, text, null);
		if (request !== requestRef.current) return;
		const oldest = page.entries[page.entries.length - 1]?.id ?? 0;
		const known = new Set((latestRef.current.entries ?? []).map(entry => entry.id));
		const older = (latestRef.current.entries ?? []).filter(entry => entry.id < oldest);
		setFresh(new Set(page.entries.filter(entry => !known.has(entry.id)).map(entry => entry.id)));
		setEntries([...page.entries, ...older]);
		if (older.length === 0) setHasMore(page.hasMore);
	}

	useRealtimeEvent("journal:updated", () => {
		if (!isReady) return;
		clearTimeout(refreshTimer.current);
		refreshTimer.current = setTimeout(() => void refresh().catch(() => undefined), 300);
	});

	useEffect(() => () => clearTimeout(refreshTimer.current), []);

	useEffect(() => {
		if (!isReady) return;
		const timer = setTimeout(() => void fetchPage(filter, query).catch(() => undefined), 250);
		return () => clearTimeout(timer);
	}, [filter, query, isReady, fetchPage]);

	const loadMore = async () => {
		if (!entries || entries.length === 0) return;
		setIsLoadingMore(true);
		try {
			const page = await journalApi.list(filter === "all" ? null : filter, query, entries[entries.length - 1].id);
			setEntries(current => [...(current ?? []), ...page.entries]);
			setHasMore(page.hasMore);
		} finally {
			setIsLoadingMore(false);
		}
	}

	return (
		<main>
			<div className={journalStyles.journal__hello}>
				<h1>{t("journal.title")}</h1>
				<p>{t("journal.subtitle")}</p>
			</div>
			<RevealWidget isOpen={status === "error" && !entries}>
				<NoticeWidget
					tone="warning"
					action={(
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t("common.retry")}
							onClick={() => void load().catch(() => undefined)}
						/>
					)}
				>
					{t("journal.failed")}
				</NoticeWidget>
			</RevealWidget>
			{status !== "error" && (
				<CardWidget>
					<div className={journalStyles.toolbar}>
						<SegmentedControlWidget
							label={t("journal.filter")}
							size="small"
							options={FILTERS.map(value => ({ value, label: t(`journal.filters.${value}`) }))}
							value={filter}
							onChange={setFilter}
						/>
						<InputSearchWidget
							borderRadius="12px"
							size="small"
							value={query}
							placeholder={t("journal.search")}
							clearLabel={t("journal.search-clear")}
							className={journalStyles.toolbar__search}
							onChange={setQuery}
						/>
					</div>
					<SkeletonRevealWidget
						ready={isRevealed && !!entries}
						skeleton={<Journal.Skeleton />}
					>
						<CrossfadeWidget swapKey={`${shownFilter}:${entries && entries.length === 0 ? "empty" : "list"}`}>
							{entries && entries.length > 0 && (
								<Journal.List
									entries={entries}
									fresh={fresh}
								/>
							)}
							{entries && entries.length === 0 && (
								<StyledTextWidget
									size="s14"
									weight="w400"
									className={journalStyles.empty}
								>
									{t("journal.empty")}
								</StyledTextWidget>
							)}
							<RevealWidget isOpen={!!entries && hasMore}>
								<div className={journalStyles.more}>
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										text={t("journal.more")}
										isLoading={isLoadingMore}
										onClick={() => void loadMore().catch(() => undefined)}
									/>
								</div>
							</RevealWidget>
						</CrossfadeWidget>
					</SkeletonRevealWidget>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={journalStyles.note}
					>
						{t("journal.note")}
					</StyledTextWidget>
				</CardWidget>
			)}
		</main>
	);
}