import clsx from "clsx";
import DOMPurify, { Config } from "dompurify";
import React, { forwardRef, useMemo } from "react";
import { TextSize, TextWeight } from "@/constants/typography.constant";
import { SAFE_LINK_URI } from "@/utils/external-links.util";

type TextTag = "span" | "p" | "h1" | "h2" | "h3";

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
	if (node.tagName === "A") {
		node.setAttribute("rel", "noopener noreferrer");
	}
});

const richSanitizeConfig: Config = {
	ALLOWED_TAGS: [
		"b", "strong", "i", "em",
		"u", "br", "span", "a"
	],
	ADD_ATTR: ["href", "target", "rel", "class"],
	ADD_URI_SAFE_ATTR: ["target"],
	ALLOWED_URI_REGEXP: SAFE_LINK_URI
}

const textSanitizeConfig: Config = {
	ALLOWED_TAGS: [],
	ALLOWED_ATTR: []
}

export const StyledTextWidget = React.memo(forwardRef<HTMLElement, {
	as?: TextTag;
	size: TextSize;
	weight: TextWeight;
	className?: string;
	style?: React.CSSProperties;
	html?: string;
	sanitize?: "rich" | "text";
	children?: React.ReactNode;
}>(({ as: Component = "span", size, weight, className, style, html, sanitize = "rich", children }, ref) => {
	const elementRef = ref as React.Ref<never>;
	const sanitizedHtml = useMemo(
		() => html === undefined ? undefined : DOMPurify.sanitize(html, sanitize === "text" ? textSanitizeConfig : richSanitizeConfig),
		[html, sanitize]
	);
	const textClassName = clsx(
		"text",
		`text-${size}`,
		`text-${weight}`,
		className
	);

	if (sanitizedHtml === undefined) {
		return (
			<Component
				ref={elementRef}
				className={textClassName}
				style={style}
			>
				{children}
			</Component>
		);
	}

	return (
		<Component
			ref={elementRef}
			className={textClassName}
			style={style}
			dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
		/>
	);
}));

StyledTextWidget.displayName = "StyledTextWidget";