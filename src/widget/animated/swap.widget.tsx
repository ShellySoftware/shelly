import { AnimatePresence, motion } from "framer-motion";
import React, { PropsWithChildren } from "react";
import swapStyles from "./swap.module.scss";

const transition = { duration: 0.18, ease: "easeOut" } as const;

export const SwapWidget = React.memo(({ swapKey, children }: PropsWithChildren<{ swapKey: string }>) => (
	<span className={swapStyles.swap}>
		<AnimatePresence
			mode="popLayout"
			initial={false}
		>
			<motion.span
				key={swapKey}
				className={swapStyles.swap__item}
				initial={{ opacity: 0, y: 4 }}
				animate={{ opacity: 1, y: 0 }}
				exit={{ opacity: 0, y: -4, transition: { duration: 0.1, ease: "easeIn" } }}
				transition={transition}
			>
				{children}
			</motion.span>
		</AnimatePresence>
	</span>
));

SwapWidget.displayName = "SwapWidget";