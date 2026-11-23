import clsx from "clsx";
import React, { PropsWithChildren, useRef } from "react";
import revealStyles from "./reveal.module.scss";

export const RevealWidget = React.memo(({ isOpen, children }: PropsWithChildren<{ isOpen: boolean }>) => {
	const shownRef = useRef(children);
	if (isOpen) shownRef.current = children;

	return (
		<div
			aria-hidden={!isOpen}
			className={clsx(
				revealStyles.reveal,
				{
					[revealStyles["reveal--open"]]: isOpen
				}
			)}
		>
			<div className={revealStyles.reveal__inner}>{shownRef.current}</div>
		</div>
	);
});

RevealWidget.displayName = "RevealWidget";