import { Variants } from "framer-motion";

export const scaleRouteAnimated: Variants = {
	initial: {
		opacity: 0,
		scale: 0.97
	},
	animate: {
		opacity: 1,
		scale: 1,
		transition: {
			duration: 0.28,
			ease: [0.25, 0.8, 0.25, 1] as const
		}
	},
	exit: {
		opacity: 0,
		scale: 0.97,
		transition: {
			duration: 0.18,
			ease: [0.4, 0, 1, 1] as const
		}
	}
}