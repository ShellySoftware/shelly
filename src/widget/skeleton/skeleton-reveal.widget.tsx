import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import React from "react";
import skeletonStyles from "./skeleton.module.scss";
import { useRevealOnce } from "@/hooks/reveal.use";

const transition = { duration: 0.25, ease: "easeOut" } as const;
const fadeVariants = {
	hidden: { opacity: 0 },
	visible: { opacity: 1 }
}

export const SkeletonRevealWidget = React.memo<{
	ready: boolean;
	skeleton: React.ReactNode;
	children: React.ReactNode;
	className?: string;
	slotClassName?: string;
	style?: React.CSSProperties;
	onRevealed?: () => void;
}>(({ ready, skeleton, children, className, slotClassName, style, onRevealed }) => (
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
					variants={fadeVariants}
					initial="hidden"
					animate="visible"
					exit="hidden"
					transition={transition}
				>
					{skeleton}
				</motion.div>
			)}
			{ready && (
				<motion.div
					key="content"
					className={className}
					style={style}
					variants={fadeVariants}
					initial="hidden"
					animate="visible"
					exit="hidden"
					transition={transition}
					onAnimationComplete={definition => {
						if (definition === "visible") onRevealed?.();
					}}
				>
					{children}
				</motion.div>
			)}
		</AnimatePresence>
	</div>
));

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