import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import React, { useRef } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "@/assets/icons/custom";
import popupStyles from "./popup.module.scss";
import { useEscapeToClose } from "@/hooks/base-widget/escape-layer.use";
import { useFocusTrap } from "@/hooks/base-widget/focus-trap.use";
import { ButtonIconWidget } from "@/widget/base-widget/button/button.widget";
import { ScrollbarWidget } from "@/widget/base-widget/scrollbar/scrollbar.widget";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const PopupWidget = React.memo<{
	isOpen: boolean;
	title: string;
	subtitle?: string;
	closeLabel: string;
	children: React.ReactNode;
	footer?: React.ReactNode;
	footerNote?: React.ReactNode;
	size?: "default" | "wide" | "viewer";
	position?: "center" | "top";
	tone?: "default" | "danger";
	actions?: React.ReactNode;
	onClose: () => void;
}>(({ isOpen, title, subtitle, closeLabel, children, footer, footerNote, size = "default", position = "center", tone = "default", actions, onClose }) => {
	const pressedOnBackdrop = useRef(false);
	const cardRef = useRef<HTMLDivElement>(null);

	useEscapeToClose(isOpen, onClose, "overlay");
	useFocusTrap(isOpen, cardRef);

	return createPortal(
		<AnimatePresence>
			{isOpen && (
				<motion.div
					data-modal-overlay
					className={clsx(
						popupStyles["popup-widget"],
						{
							[popupStyles["popup-widget--top"]]: position === "top"
						}
					)}
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={{ duration: 0.2, ease: "easeOut" }}
					onMouseDown={event => {
						pressedOnBackdrop.current = event.target === event.currentTarget
					}}
					onClick={event => {
						if (event.target === event.currentTarget && pressedOnBackdrop.current) onClose()
					}}
				>
					<motion.div
						ref={cardRef}
						role="dialog"
						tabIndex={-1}
						aria-modal
						aria-label={title}
						className={clsx(
							popupStyles["popup-widget__card"],
							{
								[popupStyles["popup-widget__card--wide"]]: size === "wide",
								[popupStyles["popup-widget__card--viewer"]]: size === "viewer",
								[popupStyles["popup-widget__card--danger"]]: tone === "danger"
							}
						)}
						initial={{ opacity: 0, y: 8, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 8, scale: 0.98 }}
						transition={{ duration: 0.2, ease: "easeOut" }}
					>
						<div className={popupStyles["popup-widget__header"]}>
							<div className={popupStyles["popup-widget__heading"]}>
								<StyledTextWidget
									as="h2"
									size="s20"
									weight="w600"
								>
									{title}
								</StyledTextWidget>
								{subtitle && (
									<StyledTextWidget
										as="p"
										size="s14"
										weight="w400"
										className={popupStyles["popup-widget__subtitle"]}
									>
										{subtitle}
									</StyledTextWidget>
								)}
							</div>
							<div className={popupStyles["popup-widget__actions"]}>
								{actions}
								<ButtonIconWidget
									icon={CloseIcon}
									label={closeLabel}
									size={20}
									onClick={onClose}
								/>
							</div>
						</div>
						{size === "viewer" ? (
							<div className={popupStyles["popup-widget__stage"]}>{children}</div>
						) : (
							<ScrollbarWidget
								maxHeight="none"
								isGutterReserved
								className={popupStyles["popup-widget__body"]}
							>
								{children}
							</ScrollbarWidget>
						)}
						{footer && <div className={popupStyles["popup-widget__footer"]}>{footer}</div>}
						{footerNote && <div className={popupStyles["popup-widget__footer-note"]}>{footerNote}</div>}
					</motion.div>
				</motion.div>
			)}
		</AnimatePresence>,
		document.body
	)
});

PopupWidget.displayName = "PopupWidget";