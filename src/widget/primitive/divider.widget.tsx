import React from "react";

export const DividerWidget = React.memo<{
	className?: string;
	as?: "div" | "li";
}>(({ className, as: Component = "div" }) => (
	<Component
		className={className}
		style={{
			height: "1px",
			backgroundColor: "var(--base-color-border-faint)"
		}}
	/>
));

DividerWidget.displayName = "DividerWidget";