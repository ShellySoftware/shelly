import { AnimatePresence } from "framer-motion";
import React from "react";
import layoutStyles from "./layout.module.scss";
import { useWholePixelCenter } from "@/hooks/whole-pixel-center.use";
import { LanguageToggleLayout } from "@/layout/language-toggle.layout";
import { LogoLayout } from "@/layout/logo.layout";
import { ThemeToggleLayout } from "@/layout/theme-toggle.layout";
import { FadeSlideYWidget } from "@/widget";

export const AuthLayout: React.FC<{ screen: string; title: string; subtitle: string; children: React.ReactNode }> = ({ screen, title, subtitle, children }) => {
	const center = useWholePixelCenter<HTMLDivElement>(true);

	return (
		<main className={layoutStyles.auth}>
			<span className={layoutStyles.auth__theme}>
				<LanguageToggleLayout />
				<ThemeToggleLayout />
			</span>
			<div
				ref={center.ref}
				className={layoutStyles.auth__center}
			>
				<AnimatePresence mode="wait">
					<FadeSlideYWidget
						key={screen}
						className={layoutStyles.auth__motion}
					>
						<section className={layoutStyles.auth__card}>
							<div className={layoutStyles.auth__head}>
								<LogoLayout />
								<h1 className={layoutStyles.auth__title}>{title}</h1>
								<p className={layoutStyles.auth__subtitle}>{subtitle}</p>
							</div>
							{children}
						</section>
					</FadeSlideYWidget>
				</AnimatePresence>
			</div>
		</main>
	);
}