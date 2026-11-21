import React from "react";

export const listRevealStyle = (index: number): React.CSSProperties => (
	{ "--entry-delay": `${Math.min(index, 10) * 0.04}s` } as React.CSSProperties
);