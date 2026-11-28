import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import editorStyles from "./editor.module.scss";
import { gitApi } from "@/api/git.api";
import { GitDiff } from "@/interfaces/git.interface";
import { CodeEditorWidget, LoaderSpinnerWidget, NoticeWidget, StyledTextWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";

export interface DiffTarget {
	path: string;
	ref: string;
}

export const DIFF_TAB_PREFIX = "diff:";

export const diffTabOf = (target: DiffTarget): string => `${DIFF_TAB_PREFIX}${target.ref}:${target.path}`;

export const diffOfTab = (tab: string): DiffTarget | null => {
	if (!tab.startsWith(DIFF_TAB_PREFIX)) return null;
	const rest = tab.slice(DIFF_TAB_PREFIX.length);
	const split = rest.indexOf(":");
	return split === -1 ? null : { ref: rest.slice(0, split), path: rest.slice(split + 1) }
}

const countLines = (text: string | null): number => (text ? text.split("\n").length : 0);

const lineChanges = (before: string | null, after: string | null): { added: number; removed: number } => {
	const left = before ? before.split("\n") : [];
	const right = after ? after.split("\n") : [];
	const counts = new Map<string, number>();
	for (const line of left) counts.set(line, (counts.get(line) ?? 0) + 1);
	let kept = 0;
	for (const line of right) {
		const known = counts.get(line) ?? 0;
		if (known > 0) {
			kept++;
			counts.set(line, known - 1);
		}
	}
	return { added: countLines(after) - kept, removed: countLines(before) - kept }
}

export const EditorDiff: React.FC<{ project: string; target: DiffTarget }> = ({ project, target }) => {
	const { t } = useTranslation();
	const [diff, setDiff] = useState<GitDiff | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let isCurrent = true;
		setDiff(null);
		setError(null);
		gitApi.diff(project, target.path, target.ref).then(found => {
			if (isCurrent) setDiff(found);
		}).catch(caught => {
			if (isCurrent) setError(errorMessage(caught));
		});
		return () => {
			isCurrent = false;
		}
	}, [project, target.path, target.ref]);

	if (error) {
		return (
			<div className={editorStyles.diff__state}>
				<NoticeWidget>{error}</NoticeWidget>
			</div>
		);
	}

	if (!diff) {
		return (
			<div className={editorStyles.diff__state}>
				<LoaderSpinnerWidget
					size={20}
					borderWidth={2}
				/>
			</div>
		);
	}

	const { added, removed } = lineChanges(diff.before, diff.after);
	const source = target.ref === "work" ? t("editor.diff.work") : t("editor.diff.commit", { hash: target.ref.slice(0, 7) });

	return (
		<div className={editorStyles.diff}>
			<div className={editorStyles.diff__head}>
				<StyledTextWidget
					size="s12"
					weight="w500"
					className={editorStyles.diff__path}
				>
					{diff.path}
				</StyledTextWidget>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={editorStyles.diff__source}
				>
					{source}
				</StyledTextWidget>
				{!diff.isBinary && (
					<span className={editorStyles.diff__counts}>
						<span className={editorStyles["diff__counts--added"]}>{`+${added}`}</span>
						<span className={editorStyles["diff__counts--removed"]}>{`−${removed}`}</span>
					</span>
				)}
			</div>
			{diff.isBinary ? (
				<div className={editorStyles.diff__state}>
					<NoticeWidget tone="warning">{t("editor.diff.binary")}</NoticeWidget>
				</div>
			) : (
				<div className={editorStyles.diff__editor}>
					<CodeEditorWidget
						key={`${diff.ref}:${diff.path}`}
						path={diff.path}
						content={diff.after ?? ""}
						original={diff.before ?? ""}
						revision={0}
						label={t("editor.diff.label", { path: diff.path })}
						isReadOnly
					/>
				</div>
			)}
		</div>
	);
}

EditorDiff.displayName = "Editor.Diff";