import clsx from "clsx";
import React, { PropsWithChildren, useRef } from "react";
import revealStyles from "./reveal.module.scss";

export const RevealWidget = React.memo(({ isOpen, isHorizontal = false, children }: PropsWithChildren<{ isOpen: boolean; isHorizontal?: boolean }>) => {
	const shownRef = useRef(children);
	if (isOpen) shownRef.current = children;

	return (
		<div
			aria-hidden={!isOpen}
			inert={!isOpen}
			className={clsx(
				revealStyles.reveal,
				{
					[revealStyles["reveal--horizontal"]]: isHorizontal,
					[revealStyles["reveal--open"]]: isOpen
				}
			)}
		>
			<div className={revealStyles.reveal__inner}>{shownRef.current}</div>
		</div>
	);
});

RevealWidget.displayName = "RevealWidget";