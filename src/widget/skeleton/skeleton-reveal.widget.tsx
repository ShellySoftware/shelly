import { AnimatePresence, motion } from "framer-motion";
import React from "react";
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
	style?: React.CSSProperties;
	onRevealed?: () => void;
}>(({ ready, skeleton, children, className, style, onRevealed }) => (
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
));

SkeletonRevealWidget.displayName = "SkeletonRevealWidget";

export const SkeletonRevealOnceWidget: React.FC<{
	scope: string;
	id: string;
	isLoaded: boolean;
	skeleton: React.ReactNode;
	children: React.ReactNode;
	className?: string;
}> = ({ scope, id, isLoaded, skeleton, children, className }) => {
	const isReady = useRevealOnce(scope, id, isLoaded);

	return (
		<SkeletonRevealWidget
			ready={isReady}
			skeleton={skeleton}
			className={className}
		>
			{children}
		</SkeletonRevealWidget>
	);
}