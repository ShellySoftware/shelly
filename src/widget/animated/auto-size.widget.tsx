import { motion, useReducedMotion } from "framer-motion";
import React, { PropsWithChildren, useEffect, useLayoutEffect, useRef, useState } from "react";

type AutoSizeAxis = "height" | "width";

const FOCUS_RING_SPACE = 4;
const HEIGHT_STYLE: React.CSSProperties = { overflowX: "visible", overflowY: "clip", marginBlock: -FOCUS_RING_SPACE }
const WIDTH_STYLE: React.CSSProperties = { flexShrink: 0, marginInline: -FOCUS_RING_SPACE }
const HEIGHT_CONTENT_STYLE: React.CSSProperties = { display: "flow-root", paddingBlock: FOCUS_RING_SPACE }
const WIDTH_CONTENT_STYLE: React.CSSProperties = { display: "flow-root", width: "max-content", paddingInline: FOCUS_RING_SPACE }
const TRANSITION = { duration: 0.25, ease: [0.23, 1, 0.32, 1] } as const;
const INSTANT = { duration: 0 } as const;

const radiusOf = (content: HTMLElement): number => {
	let element = content.firstElementChild;
	while (element) {
		const radius = parseFloat(getComputedStyle(element).borderTopRightRadius);
		if (radius > 0) return radius;
		element = element.firstElementChild;
	}
	return 0;
}

export const AutoSize = ({ axis, isOpen = true, className, children }: PropsWithChildren<{ axis: AutoSizeAxis; isOpen?: boolean; className?: string }>) => {
	const contentRef = useRef<HTMLDivElement>(null);
	const lastRef = useRef<number | null>(null);
	const isSettledRef = useRef(false);
	const [measured, setMeasured] = useState<number | "auto">("auto");
	const [radius, setRadius] = useState(0);
	const [isMoving, setIsMoving] = useState(false);
	const reduceMotion = useReducedMotion();
	const target = isOpen ? measured : 0;
	const isAnimated = isSettledRef.current && !reduceMotion;

	useLayoutEffect(() => {
		const content = contentRef.current;
		if (!content) return;
		const observer = new ResizeObserver(([entry]) => {
			const box = entry.borderBoxSize?.[0];
			const size = axis === "height" ? box?.blockSize ?? content.offsetHeight : Math.ceil(box?.inlineSize ?? content.offsetWidth);
			const last = lastRef.current;
			lastRef.current = size;
			if (last !== null && Math.abs(last - size) < 1) return;
			setMeasured(size);
			if (axis === "width") setRadius(radiusOf(content));
		});
		observer.observe(content);
		return () => observer.disconnect();
	}, [axis]);

	useEffect(() => {
		if (measured !== "auto") isSettledRef.current = true;
	});

	const isClipped = axis === "width" && (!isOpen || isMoving);

	return (
		<motion.div
			className={className}
			style={axis === "height" ? HEIGHT_STYLE : { ...WIDTH_STYLE, overflowX: isClipped ? "clip" : "visible", clipPath: isClipped ? `inset(0 round ${radius}px)` : "none" }}
			initial={false}
			animate={{ [axis]: target }}
			transition={isAnimated ? TRANSITION : INSTANT}
			onAnimationStart={() => setIsMoving(true)}
			onAnimationComplete={() => setIsMoving(false)}
		>
			<div
				ref={contentRef}
				style={axis === "height" ? HEIGHT_CONTENT_STYLE : WIDTH_CONTENT_STYLE}
			>
				{children}
			</div>
		</motion.div>
	);
}

export const AutoHeightWidget = React.memo(({ className, children }: PropsWithChildren<{ className?: string }>) => (
	<AutoSize
		axis="height"
		className={className}
	>
		{children}
	</AutoSize>
));

AutoHeightWidget.displayName = "AutoHeightWidget";

export const AutoWidthWidget = React.memo(({ className, children }: PropsWithChildren<{ className?: string }>) => (
	<AutoSize
		axis="width"
		className={className}
	>
		{children}
	</AutoSize>
));

AutoWidthWidget.displayName = "AutoWidthWidget";