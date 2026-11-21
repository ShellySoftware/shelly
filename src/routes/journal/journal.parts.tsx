import clsx from "clsx";
import React from "react";
import { useTranslation } from "react-i18next";
import { CategoryIcon, DangerIcon, ShieldDoneIcon, SwapIcon } from "@/assets/icons/iconly/bold";
import journalStyles from "./journal.module.scss";
import { JournalEntry, JournalKind } from "@/interfaces/journal.interface";
import { SkeletonWidget, StyledTextWidget, TagWidget } from "@/widget";
import { pickLocalized } from "@/utils/format.util";

const KIND_ICONS = { security: ShieldDoneIcon, action: SwapIcon, error: DangerIcon, system: CategoryIcon } satisfies Record<JournalKind, unknown>;

const dayKey = (time: number): string => {
	const date = new Date(time);
	return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

const List: React.FC<{ entries: JournalEntry[] }> = ({ entries }) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
	const time = new Intl.DateTimeFormat(language, { hour: "2-digit", minute: "2-digit" });
	const day = new Intl.DateTimeFormat(language, { day: "numeric", month: "long", weekday: "long" });
	const today = dayKey(Date.now());
	const yesterday = dayKey(Date.now() - 24 * 60 * 60 * 1000);

	return (
		<div className={journalStyles.entries}>
			{entries.map((entry, index) => {
				const key = dayKey(entry.at);
				const Icon = KIND_ICONS[entry.kind];
				return (
					<React.Fragment key={entry.id}>
						{(index === 0 || dayKey(entries[index - 1].at) !== key) && (
							<StyledTextWidget
								size="s12"
								weight="w500"
								className={journalStyles.day}
							>
								{key === today ? t("journal.today") : key === yesterday ? t("journal.yesterday") : day.format(entry.at)}
							</StyledTextWidget>
						)}
						<div className={journalStyles.entry}>
							<span className={journalStyles.entry__time}>{time.format(entry.at)}</span>
							<span
								aria-hidden
								className={clsx(journalStyles.entry__icon, journalStyles[`entry__icon--${entry.kind}`])}
							>
								<Icon size={16} />
							</span>
							<span className={journalStyles.entry__body}>
								<StyledTextWidget
									size="s14"
									weight="w500"
								>
									{pickLocalized(entry.text, language)}
								</StyledTextWidget>
								{entry.details && <span className={journalStyles.entry__details}>{entry.details}</span>}
							</span>
							<TagWidget tone="neutral">{pickLocalized(entry.source, language)}</TagWidget>
						</div>
					</React.Fragment>
				);
			})}
		</div>
	);
}

List.displayName = "Journal.List";

const Skeleton: React.FC = () => (
	<div className={journalStyles.entries}>
		<SkeletonWidget height={48} />
		<SkeletonWidget height={48} />
		<SkeletonWidget height={48} />
		<SkeletonWidget height={48} />
		<SkeletonWidget height={48} />
	</div>
);

Skeleton.displayName = "Journal.Skeleton";

export const Journal = { List, Skeleton }