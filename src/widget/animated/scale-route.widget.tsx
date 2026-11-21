import { motion } from "framer-motion";
import React, { PropsWithChildren } from "react";
import { scaleRouteAnimated } from "@/animated/scale-route.animated";

export const ScaleRouteWidget = React.memo(({ children }: PropsWithChildren) => (
	<motion.div
		style={{ transformOrigin: "center top" }}
		variants={scaleRouteAnimated}
		initial="initial"
		animate="animate"
		exit="exit"
	>
		{children}
	</motion.div>
));

ScaleRouteWidget.displayName = "ScaleRouteWidget";