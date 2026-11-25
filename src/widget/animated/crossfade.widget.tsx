import { AnimatePresence, motion } from "framer-motion";
import React, { PropsWithChildren } from "react";

const variants = {
	initial: { opacity: 0, y: 6 },
	animate: { opacity: 1, y: 0, transition: { duration: 0.2, ease: [0.25, 0.8, 0.25, 1] as const } },
	exit: { opacity: 0, y: -4, transition: { duration: 0.12, ease: [0.4, 0, 1, 1] as const } }
}

export const CrossfadeWidget = React.memo(({ swapKey, className, children }: PropsWithChildren<{ swapKey: string; className?: string }>) => (
	<AnimatePresence
		mode="wait"
		initial={false}
	>
		<motion.div
			key={swapKey}
			className={className}
			variants={variants}
			initial="initial"
			animate="animate"
			exit="exit"
		>
			{children}
		</motion.div>
	</AnimatePresence>
));

CrossfadeWidget.displayName = "CrossfadeWidget";