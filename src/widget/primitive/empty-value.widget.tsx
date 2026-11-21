import React from "react";
import { EmptyValueSize } from "@/constants/typography.constant";

export const EmptyValueWidget = React.memo<{
	size?: EmptyValueSize;
	className?: string;
}>(({ size = "s20", className }) => (
	<span
		aria-hidden
		className={className}
		style={{
			fontSize: `${size.slice(1)}px`,
			color: "var(--base-color-text-muted)"
		}}
	>
		—
	</span>
));

EmptyValueWidget.displayName = "EmptyValueWidget";