import React, { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import journalStyles from "./journal.module.scss";
import { CloseIcon } from "@/assets/icons/custom";
import { useCachedState } from "@/hooks/cached-state.use";
import { useLatest } from "@/hooks/latest.use";
import { useRealtimeEvent } from "@/hooks/realtime/realtime-event.use";
import { useRealtimeNode } from "@/hooks/realtime/realtime-node.use";
import { useRevealOnce } from "@/hooks/reveal.use";
import { dialogApi } from "@/api/dialog.api";
import { journalApi } from "@/api/journal.api";
import { previewOr } from "@/api/mock.api";
import { DropdownMenuHandle } from "@/interfaces/base-widgets.interface";
import { JournalEntry, JournalFilter, JournalKind, JournalQuery } from "@/interfaces/journal.interface";
import { Journal } from "@/routes/journal/journal.parts";
import { ButtonWidget, CardWidget, CrossfadeWidget, DropdownMenuWidget, InputSearchWidget, NoticeWidget, RevealWidget, SegmentedControlWidget, SkeletonRevealWidget, StyledTextWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { pickLocalized } from "@/utils/format.util";

type Kind = "all" | JournalKind;
type ExportFormat = "csv" | "json";

const KINDS: Kind[] = ["all", "security", "action", "error", "system"];
const DEEP_LINK_PAGES = 10;

interface View {
	kind: Kind;
	query: string;
	filter: JournalFilter | null;
}

const BLANK: View = { kind: "all", query: "", filter: null }

const viewKey = (view: View): string => `${view.kind}:${view.filter?.facet ?? ""}:${view.filter?.value ?? ""}`;

const queryOf = (view: View, before: number | null = null): JournalQuery => ({
	kind: view.kind === "all" ? null : view.kind,
	query: view.query,
	filter: view.filter,
	before
});

const csvCell = (value: string): string => (/[",\n;]/.test(value) ? `"${value.replace(/"/g, "\"\"")}"` : value);

const exportText = (entries: JournalEntry[], format: ExportFormat, language: string): string => {
	if (format === "json") return JSON.stringify(entries, null, "\t");
	const header = ["time", "kind", "event", "text", "details", "source", "failed", "context"];
	const rows = entries.map(entry => [
		new Date(entry.at).toISOString(),
		entry.kind,
		entry.event ?? "",
		pickLocalized(entry.text, language),
		entry.details ?? "",
		pickLocalized(entry.source, language),
		entry.isFailed ? "yes" : "no",
		entry.context ? JSON.stringify(entry.context) : ""
	].map(csvCell).join(","));
	return [header.join(","), ...rows].join("\n");
}

export const JournalRoute: React.FC = () => {
	const { t, i18n } = useTranslation();
	const [searchParams, setSearchParams] = useSearchParams();
	const [entries, setEntries] = useCachedState<JournalEntry[]>("journal");
	const [hasMore, setHasMore] = useState(false);
	const [view, setView] = useState<View>(BLANK);
	const [shownKey, setShownKey] = useState(() => viewKey(BLANK));
	const [fresh, setFresh] = useState<Set<number>>(() => new Set());
	const [openId, setOpenId] = useState<number | null>(null);
	const [isLoadingMore, setIsLoadingMore] = useState(false);
	const [isExporting, setIsExporting] = useState(false);
	const [exportError, setExportError] = useState<string | null>(null);
	const requestRef = useRef(0);
	const exportRef = useRef<HTMLSpanElement>(null);
	const exportMenuRef = useRef<DropdownMenuHandle>(null);

	const fetchPage = useCallback(async (next: View) => {
		const request = ++requestRef.current;
		const page = await journalApi.list(queryOf(next));
		if (request !== requestRef.current) return null;
		setEntries(page.entries);
		setHasMore(page.hasMore);
		setShownKey(viewKey(next));
		setFresh(new Set());
		return page;
	}, []);
	const load = useCallback(async () => {
		await fetchPage(BLANK);
	}, [fetchPage]);
	const { status } = useRealtimeNode("journal", load);
	const isReady = status === "ready";
	const isRevealed = useRevealOnce("section", "journal", !!entries);
	const latestRef = useLatest({ view, entries });
	const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	const refresh = async () => {
		const { view: current } = latestRef.current;
		const request = ++requestRef.current;
		const page = await journalApi.list(queryOf(current));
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
		const timer = setTimeout(() => void fetchPage(view).catch(() => undefined), 250);
		return () => clearTimeout(timer);
	}, [view, isReady, fetchPage]);

	const linkedId = Number(searchParams.get("entry")) || null;

	useEffect(() => {
		if (!isReady || !linkedId) return;
		let isActive = true;
		const reveal = async () => {
			const blank = BLANK;
			setView(blank);
			let page = await fetchPage(blank);
			let list = page?.entries ?? [];
			for (let index = 0; isActive && page?.hasMore && !list.some(entry => entry.id === linkedId) && index < DEEP_LINK_PAGES; index++) {
				page = await journalApi.list(queryOf(blank, list[list.length - 1].id));
				list = [...list, ...page.entries];
				setEntries(list);
				setHasMore(page.hasMore);
			}
			if (!isActive) return;
			setOpenId(linkedId);
			setSearchParams(current => {
				const next = new URLSearchParams(current);
				next.delete("entry");
				return next;
			}, { replace: true });
			setTimeout(() => document.getElementById(`journal-entry-${linkedId}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 400);
		}
		void reveal().catch(() => undefined);
		return () => {
			isActive = false;
		}
	}, [isReady, linkedId, fetchPage, setSearchParams]);

	const loadMore = async () => {
		if (!entries || entries.length === 0) return;
		setIsLoadingMore(true);
		try {
			const page = await journalApi.list(queryOf(view, entries[entries.length - 1].id));
			setEntries(current => [...(current ?? []), ...page.entries]);
			setHasMore(page.hasMore);
		} finally {
			setIsLoadingMore(false);
		}
	}

	const exportAs = async (format: ExportFormat) => {
		setIsExporting(true);
		setExportError(null);
		try {
			const items = await journalApi.export(queryOf(view));
			const stamp = new Date().toISOString().slice(0, 10);
			const content = exportText(items, format, i18n.language);
			await previewOr(() => dialogApi.saveText(t("journal.export.title"), `shelly-journal-${stamp}.${format}`, content), () => true, 300);
		} catch (caught) {
			setExportError(errorMessage(caught));
		} finally {
			setIsExporting(false);
		}
	}

	const update = (patch: Partial<View>) => {
		setOpenId(null);
		setView(current => ({ ...current, ...patch }));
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
							options={KINDS.map(value => ({ value, label: t(`journal.filters.${value}`) }))}
							value={view.kind}
							onChange={kind => update({ kind })}
						/>
						<span className={journalStyles.toolbar__group}>
							<InputSearchWidget
								borderRadius="12px"
								size="small"
								value={view.query}
								placeholder={t("journal.search")}
								clearLabel={t("journal.search-clear")}
								className={journalStyles.toolbar__search}
								onChange={query => update({ query })}
							/>
							<span ref={exportRef}>
								<ButtonWidget
									variant="secondary"
									size="small"
									borderRadius="12px"
									text={t("journal.export.button")}
									isLoading={isExporting}
									onClick={() => {
										const rect = exportRef.current?.getBoundingClientRect();
										if (rect) exportMenuRef.current?.openAt(rect.right, rect.top, rect.height, true);
									}}
								/>
								<DropdownMenuWidget
									ref={exportMenuRef}
									label={t("journal.export.button")}
									items={[
										{ label: t("journal.export.csv"), onClick: () => void exportAs("csv") },
										{ label: t("journal.export.json"), onClick: () => void exportAs("json") }
									]}
								/>
							</span>
						</span>
					</div>
					<RevealWidget isOpen={!!view.filter}>
						<div className={journalStyles.filters}>
							{view.filter && (
								<button
									type="button"
									className={journalStyles.chip}
									title={t("journal.filter-clear")}
									onClick={() => update({ filter: null })}
								>
									<span>{t(`journal.facets.${view.filter.facet}`)}:</span>
									<strong>{view.filter.value}</strong>
									<CloseIcon size={12} />
								</button>
							)}
						</div>
					</RevealWidget>
					<RevealWidget isOpen={!!exportError}>
						<NoticeWidget tone="danger">{exportError}</NoticeWidget>
					</RevealWidget>
					<SkeletonRevealWidget
						ready={isRevealed && !!entries}
						skeleton={<Journal.Skeleton />}
					>
						<CrossfadeWidget swapKey={`${shownKey}:${entries && entries.length === 0 ? "empty" : "list"}`}>
							{entries && entries.length > 0 && (
								<Journal.List
									entries={entries}
									fresh={fresh}
									openId={openId}
									onOpen={setOpenId}
									onFilter={filter => update({ filter })}
									onChanged={() => void refresh().catch(() => undefined)}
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