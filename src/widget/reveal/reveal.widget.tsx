import clsx from "clsx";
import React, { PropsWithChildren, useEffect, useRef, useState } from "react";
import revealStyles from "./reveal.module.scss";

export const RevealWidget = React.memo(({ isOpen, isHorizontal = false, isAppearing = false, children }: PropsWithChildren<{ isOpen: boolean; isHorizontal?: boolean; isAppearing?: boolean }>) => {
	const shownRef = useRef(children);
	const [isMounted, setIsMounted] = useState(!isAppearing);
	const isShown = isOpen && isMounted;
	if (isOpen) shownRef.current = children;

	useEffect(() => {
		if (isMounted) return;
		const frame = requestAnimationFrame(() => requestAnimationFrame(() => setIsMounted(true)));
		return () => cancelAnimationFrame(frame);
	}, [isMounted]);

	return (
		<div
			aria-hidden={!isShown}
			inert={!isShown}
			className={clsx(
				revealStyles.reveal,
				{
					[revealStyles["reveal--horizontal"]]: isHorizontal,
					[revealStyles["reveal--open"]]: isShown
				}
			)}
		>
			<div className={revealStyles.reveal__inner}>{shownRef.current}</div>
		</div>
	);
});

RevealWidget.displayName = "RevealWidget";