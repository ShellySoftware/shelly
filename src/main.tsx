import { MotionConfig } from "framer-motion";
import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app";
import { applyStoredTheme, followSystemTheme } from "@/hooks/theme.use";
import { WindowLayout } from "@/layout/window/window.layout";
import { IslandRoute } from "@/routes/island/island.route";
import { ProjectWindowRoute } from "@/routes/project-window/project-window.route";
import { WidgetRoute } from "@/routes/widget/widget.route";
import { blockBrowserMenu, blockBrowserShortcuts } from "@/utils/browser-defaults.util";
import { initI18n } from "@/utils/i18n.util";
import { trackPrimaryPress } from "@/utils/press-state.util";
import { quietFocusAfterMouseEscape } from "@/utils/quiet-focus.util";
import { trackTabFocus } from "@/utils/tab-focus.util";

import "@/assets/styles/body.scss";
import "@/assets/styles/root-base.scss";
import "@/assets/styles/file-icons.scss";

applyStoredTheme();
followSystemTheme();
initI18n();
trackPrimaryPress();
quietFocusAfterMouseEscape();
trackTabFocus();
blockBrowserShortcuts();
blockBrowserMenu();

const isIsland = window.location.pathname === "/island";
const isWidget = window.location.pathname === "/widget";
const isProjectWindow = window.location.pathname === "/project-window";

createRoot(document.getElementById("root")!).render(isIsland ? <IslandRoute /> : isWidget ? <WidgetRoute /> : isProjectWindow ? <ProjectWindowRoute /> : (
	<React.StrictMode>
		<MotionConfig reducedMotion="user">
			<WindowLayout>
				<App />
			</WindowLayout>
		</MotionConfig>
	</React.StrictMode>
));