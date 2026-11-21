import clsx from "clsx";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import layoutStyles from "./layout.module.scss";
import { useWholePixelWidth } from "@/hooks/whole-pixel-width.use";
import { useRealtime } from "@/context/realtime.context";
import { sessionApi } from "@/api/session.api";
import { NAVIGATION } from "@/constants/navigation.constant";
import { Header } from "@/layout/header/header.parts";
import { LogoLayout } from "@/layout/logo.layout";
import { ScaleRouteWidget, TagWidget, TooltipWidget } from "@/widget";
import { session } from "@/utils/session.util";

export const AppLayout: React.FC<{ server: string; onChangeServer: () => void }> = ({ server, onChangeServer }) => {
	const { t } = useTranslation();
	const { isConnected } = useRealtime();
	const location = useLocation();
	const navigationWidth = useWholePixelWidth<HTMLElement>(NAVIGATION.map(item => t(`navigation.${item.key}`)).join("|"));
	const [isLost, setIsLost] = useState(false);

	useEffect(() => {
		if (isConnected) {
			setIsLost(false);
			return;
		}
		const timer = setTimeout(() => setIsLost(true), 2000);
		return () => clearTimeout(timer);
	}, [isConnected]);
	const signOut = () => {
		void sessionApi.signOut().catch(() => undefined).finally(() => session.set(false));
	}

	return (
		<div className={layoutStyles.app}>
			<header className={layoutStyles.header}>
				<LogoLayout />
				<Header.Server
					server={server}
					onChangeServer={onChangeServer}
				/>
				<nav
					ref={navigationWidth.ref}
					aria-label={t("navigation.label")}
					className={layoutStyles.navigation}
				>
					{NAVIGATION.map(item => (item.to ? (
						<NavLink
							key={item.key}
							to={item.to}
							end={item.to === "/"}
							className={({ isActive }) => clsx(layoutStyles["navigation__link"], { [layoutStyles["navigation__link--active"]]: isActive })}
						>
							{t(`navigation.${item.key}`)}
						</NavLink>
					) : (
						<span
							key={item.key}
							title={t("navigation.soon")}
							className={clsx(layoutStyles["navigation__link"], layoutStyles["navigation__link--soon"])}
						>
							{t(`navigation.${item.key}`)}
						</span>
					)))}
				</nav>
				{isLost && (
					<TooltipWidget text={t("connection.lost-hint")}>
						<TagWidget
							tone="warning"
							hasDot
						>
							{t("connection.lost")}
						</TagWidget>
					</TooltipWidget>
				)}
				<Header.Create />
				<Header.Search />
				<Header.Notifications />
				<Header.Menu onSignOut={signOut} />
			</header>
			<ScaleRouteWidget key={location.pathname.split("/")[1]}>
				<Outlet />
			</ScaleRouteWidget>
		</div>
	);
}