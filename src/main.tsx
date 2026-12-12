import { MotionConfig } from "framer-motion";
import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app";
import { DockRoute } from "@/routes/taskbar/dock.route";
import { applyStoredTheme, followSystemTheme } from "@/hooks/theme.use";
import { WindowLayout } from "@/layout/window/window.layout";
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

const isDock = window.location.pathname === "/taskbar/dock";

createRoot(document.getElementById("root")!).render(isDock ? <DockRoute /> : (
	<React.StrictMode>
		<MotionConfig reducedMotion="user">
			<WindowLayout>
				<App />
			</WindowLayout>
		</MotionConfig>
	</React.StrictMode>
));