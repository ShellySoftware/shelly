import { Variants } from "framer-motion";

export const fadeSlideYAnimated: Variants = {
	initial: {
		opacity: 0,
		y: 20,
		scale: 0.98
	},
	animate: {
		opacity: 1,
		y: 0,
		scale: 1,
		transition: {
			duration: 0.3,
			ease: [0.25, 0.8, 0.25, 1] as const
		}
	},
	exit: {
		opacity: 0,
		y: 10,
		scale: 0.98,
		transition: {
			duration: 0.2,
			ease: [0.4, 0, 1, 1] as const
		}
	}
}