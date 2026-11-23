import clsx from "clsx";
import React from "react";
import focusRingStyles from "./focus-ring.module.scss";

export const FocusRingWidget = ({ children }: {
	children: React.ReactElement<{ className?: string }>;
}) => React.cloneElement(children, {
	className: clsx(
		children.props.className,
		focusRingStyles["focus-ring-widget"]
	)
});