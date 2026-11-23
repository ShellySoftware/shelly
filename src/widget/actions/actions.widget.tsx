import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import React, { useLayoutEffect, useRef, useState } from "react";
import actionsStyles from "./actions.module.scss";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const ActionsWidget: React.FC<{
	align?: "start" | "end";
	status?: string | null;
	className?: string;
	children: React.ReactNode;
}> = ({ align = "end", status = null, className, children }) => {
	const buttonsRef = useRef<HTMLDivElement>(null);
	const statusRef = useRef<HTMLSpanElement>(null);
	const [isWrapped, setIsWrapped] = useState(false);

	useLayoutEffect(() => {
		const buttons = buttonsRef.current;
		const text = statusRef.current;
		if (!buttons || !text || !status) return;
		const measure = () => setIsWrapped(text.offsetTop >= buttons.offsetTop + buttons.offsetHeight);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(buttons.parentElement ?? buttons);
		return () => observer.disconnect();
	}, [status]);

	return (
		<div
			className={clsx(
				actionsStyles["actions-widget"],
				actionsStyles[`actions-widget--${align}`],
				{
					[actionsStyles["actions-widget--wrapped"]]: isWrapped
				},
				className
			)}
		>
			<div
				ref={buttonsRef}
				className={actionsStyles["actions-widget__buttons"]}
			>
				{children}
			</div>
			<span
				ref={statusRef}
				aria-live="polite"
				className={actionsStyles["actions-widget__status"]}
			>
				<AnimatePresence initial={false}>
					{status && (
						<motion.span
							key={status}
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.18 }}
						>
							<StyledTextWidget
								size="s14"
								weight="w500"
								className={actionsStyles["actions-widget__text"]}
							>
								{status}
							</StyledTextWidget>
						</motion.span>
					)}
				</AnimatePresence>
			</span>
		</div>
	);
}