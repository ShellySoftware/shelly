import { motion } from "framer-motion";
import React, { PropsWithChildren } from "react";
import { fadeSlideYAnimated } from "@/animated/fade-slide-y.animated";

export const FadeSlideYWidget = React.memo(({ children, className }: PropsWithChildren<{ className?: string }>) => (
	<motion.div
		className={className}
		variants={fadeSlideYAnimated}
		initial="initial"
		animate="animate"
		exit="exit"
	>
		{children}
	</motion.div>
));

FadeSlideYWidget.displayName = "FadeSlideYWidget";