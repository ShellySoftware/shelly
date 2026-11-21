import React, { PropsWithChildren } from "react";
import windowStyles from "./window.module.scss";
import { TitleWindowLayout } from "@/layout/title-window/title-window.layout";

export const WindowLayout: React.FC<PropsWithChildren> = ({ children }) => (
	<div className={windowStyles["window-layout"]}>
		<TitleWindowLayout />
		<div className={windowStyles["window-layout__content"]}>{children}</div>
	</div>
);