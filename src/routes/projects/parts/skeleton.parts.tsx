import clsx from "clsx";
import React from "react";
import projectsStyles from "../projects.module.scss";
import skeletonStyles from "./skeleton.module.scss";
import { ProjectTab } from "@/interfaces/projects.interface";
import { CardWidget, SkeletonHeadingWidget, SkeletonLineWidget, SkeletonRowsWidget, SkeletonWidget } from "@/widget";

export const TabsSkeleton: React.FC = () => (
	<div className={projectsStyles.projects__tabs}>
		<SkeletonWidget
			width={720}
			height={46}
			rounded="12px"
		/>
	</div>
);

TabsSkeleton.displayName = "Projects.TabsSkeleton";

const FIELD_TITLES = ["38%", "26%", "44%", "52%", "34%"];
const FIELD_HINTS = ["62%", "80%", "72%", "68%", "76%"];

const SettingsSkeleton: React.FC = () => (
	<CardWidget>
		<SkeletonHeadingWidget
			width={100}
			action={82}
			actionHeight={22}
		/>
		<div className={projectsStyles.form}>
			{FIELD_TITLES.map((title, index) => (
				<div
					key={index}
					className={projectsStyles.field}
				>
					<span className={projectsStyles.field__text}>
						<SkeletonLineWidget
							width={title}
							height={12}
							box={20}
						/>
						<span>
							<SkeletonLineWidget
								width={FIELD_HINTS[index]}
								box={16}
							/>
							{index % 2 === 1 && (
								<SkeletonLineWidget
									width="40%"
									box={16}
								/>
							)}
						</span>
					</span>
					<SkeletonWidget
						height={48}
						rounded="12px"
					/>
				</div>
			))}
		</div>
		<span className={skeletonStyles.actions}>
			<SkeletonWidget
				width={128}
				height={48}
				rounded="12px"
			/>
			<SkeletonWidget
				width={138}
				height={48}
				rounded="12px"
			/>
		</span>
	</CardWidget>
);

SettingsSkeleton.displayName = "Projects.SettingsSkeleton";

const StatusSkeleton: React.FC = () => (
	<div className={projectsStyles.projects__side}>
		<CardWidget>
			<SkeletonHeadingWidget
				width={80}
				actionHeight={22}
			/>
			<div className={projectsStyles.badge}>
				<SkeletonWidget
					width={44}
					height={44}
					rounded="12px"
				/>
				<span className={projectsStyles.badge__body}>
					<SkeletonLineWidget
						width="40%"
						height={12}
						box={20}
					/>
					<span>
						<SkeletonLineWidget
							width="90%"
							box={16}
						/>
						<SkeletonLineWidget
							width="70%"
							box={16}
						/>
					</span>
				</span>
			</div>
			<div className={projectsStyles.badge__actions}>
				<SkeletonWidget
					height={36}
					rounded="12px"
				/>
				<SkeletonWidget
					height={36}
					rounded="12px"
				/>
			</div>
			<div className={projectsStyles.status}>
				{[84, 76, 60, 36].map((width, index) => (
					<span
						key={index}
						className={projectsStyles.status__row}
					>
						<SkeletonLineWidget
							width={width}
							box={20}
						/>
						<SkeletonLineWidget
							width={[64, 40, 36, 60][index]}
							height={12}
							box={20}
						/>
					</span>
				))}
			</div>
			<div className={projectsStyles.status__actions}>
				{[0, 1, 2].map(index => (
					<SkeletonWidget
						key={index}
						height={48}
						rounded="12px"
					/>
				))}
			</div>
		</CardWidget>
	</div>
);

StatusSkeleton.displayName = "Projects.StatusSkeleton";

const TAB_HEADS: Record<ProjectTab, number> = { interface: 36, code: 36, map: 22, settings: 22, api: 22, domains: 36, logs: 46, permissions: 22 }

export const DetailSkeleton: React.FC<{ tab: ProjectTab }> = ({ tab }) => {
	const isWide = tab === "interface" || tab === "map";

	return (
		<>
			<div className={clsx(
				projectsStyles.projects__pane,
				{
					[projectsStyles.projects__wide]: isWide
				}
			)}>
				{tab === "settings" ? <SettingsSkeleton /> : (
					<CardWidget>
						<SkeletonHeadingWidget
							width={120}
							action={TAB_HEADS[tab] > 22 ? 140 : 0}
							actionHeight={TAB_HEADS[tab]}
						/>
						{isWide ? (
							<SkeletonWidget
								height={tab === "map" ? 260 : 460}
								rounded="12px"
							/>
						) : (
							<SkeletonRowsWidget
								rows={5}
								side={120}
								sideHeight={36}
								rowHeight={40}
								gap={24}
							/>
						)}
					</CardWidget>
				)}
			</div>
			{!isWide && <StatusSkeleton />}
		</>
	);
}

DetailSkeleton.displayName = "Projects.DetailSkeleton";

const LIST_NAMES = ["70%", "62%", "54%", "40%", "46%"];

export const Skeleton: React.FC<{ tab: ProjectTab }> = ({ tab }) => (
	<>
		<TabsSkeleton />
		<div className={projectsStyles.projects__grid}>
			<CardWidget className={projectsStyles.list}>
				<div className={projectsStyles.list__items}>
					{LIST_NAMES.map((width, index) => (
						<span
							key={index}
							className={skeletonStyles.item}
						>
							<SkeletonWidget
								width={28}
								height={28}
								rounded="12px"
							/>
							<SkeletonLineWidget
								width={width}
								height={12}
								box={20}
							/>
							<SkeletonWidget
								width={8}
								height={8}
								rounded="pill"
							/>
						</span>
					))}
				</div>
			</CardWidget>
			<div className={clsx(
				projectsStyles.projects__detail,
				projectsStyles["projects__detail-slot"]
			)}>
				<DetailSkeleton tab={tab} />
			</div>
		</div>
	</>
);

Skeleton.displayName = "Projects.Skeleton";