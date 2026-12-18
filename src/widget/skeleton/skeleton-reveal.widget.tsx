import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import React, { useRef } from "react";
import skeletonStyles from "./skeleton.module.scss";
import { useRevealOnce } from "@/hooks/reveal.use";

const SKELETON_OUT_S = 0.12;
const transition = { duration: 0.22, ease: "easeOut" } as const;
const skeletonVariants = {
	hidden: { opacity: 0, transition: { duration: SKELETON_OUT_S, ease: "easeIn" as const } },
	visible: { opacity: 1, transition }
}
const contentVariants = {
	hidden: { opacity: 0, transition },
	visible: { opacity: 1, transition: { ...transition, delay: SKELETON_OUT_S } }
}

export const SkeletonRevealWidget = React.memo<{
	ready: boolean;
	skeleton: React.ReactNode;
	children: React.ReactNode;
	className?: string;
	slotClassName?: string;
	style?: React.CSSProperties;
	onRevealed?: () => void;
}>(({ ready, skeleton, children, className, slotClassName, style, onRevealed }) => {
	const wasReady = useRef(ready).current;

	return (
		<div
			className={clsx(
				skeletonStyles["skeleton-reveal"],
				slotClassName
			)}
		>
			<AnimatePresence mode="popLayout">
				{!ready && skeleton !== null && (
					<motion.div
						key="skeleton"
						className={className}
						style={style}
						variants={skeletonVariants}
						initial="hidden"
						animate="visible"
						exit="hidden"
					>
						{skeleton}
					</motion.div>
				)}
				{ready && (
					<motion.div
						key="content"
						className={className}
						style={style}
						variants={contentVariants}
						initial={wasReady ? false : "hidden"}
						animate="visible"
						exit="hidden"
						onAnimationComplete={definition => {
							if (definition === "visible") onRevealed?.();
						}}
					>
						{children}
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
});

SkeletonRevealWidget.displayName = "SkeletonRevealWidget";

export const SkeletonRevealOnceWidget: React.FC<{
	scope: string;
	id: string;
	isLoaded: boolean;
	skeleton: React.ReactNode;
	children: React.ReactNode;
	className?: string;
	slotClassName?: string;
}> = ({ scope, id, isLoaded, skeleton, children, className, slotClassName }) => {
	const isReady = useRevealOnce(scope, id, isLoaded);

	return (
		<SkeletonRevealWidget
			ready={isReady}
			skeleton={skeleton}
			className={className}
			slotClassName={slotClassName}
		>
			{children}
		</SkeletonRevealWidget>
	);
}