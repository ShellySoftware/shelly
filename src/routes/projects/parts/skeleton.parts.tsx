import React from "react";
import projectsStyles from "../projects.module.scss";
import { CardWidget, SkeletonHeadingWidget, SkeletonRowsWidget, SkeletonWidget } from "@/widget";

export const TabsSkeleton: React.FC = () => (
	<div className={projectsStyles.projects__tabs}>
		<SkeletonWidget
			width={640}
			height={46}
			rounded="12px"
		/>
	</div>
);

TabsSkeleton.displayName = "Projects.TabsSkeleton";

export const DetailSkeleton: React.FC = () => (
	<>
		<CardWidget>
			<SkeletonHeadingWidget action={84} />
			<SkeletonRowsWidget
				rows={5}
				side={260}
				gap={28}
			/>
		</CardWidget>
		<div className={projectsStyles.projects__side}>
			<CardWidget>
				<SkeletonHeadingWidget width={80} />
				<SkeletonRowsWidget
					rows={1}
					icon={44}
				/>
				<SkeletonRowsWidget
					rows={4}
					lines={1}
					side={70}
					gap={12}
				/>
				<SkeletonWidget
					height={46}
					rounded="12px"
				/>
			</CardWidget>
		</div>
	</>
);

DetailSkeleton.displayName = "Projects.DetailSkeleton";

export const Skeleton: React.FC = () => (
	<>
		<TabsSkeleton />
		<div className={projectsStyles.projects__grid}>
			<CardWidget>
				<SkeletonRowsWidget
					rows={4}
					icon={28}
					lines={1}
					gap={16}
				/>
			</CardWidget>
			<DetailSkeleton />
		</div>
	</>
);

Skeleton.displayName = "Projects.Skeleton";