import clsx from "clsx";
import React from "react";
import { Link } from "react-router-dom";
import listStyles from "./list.module.scss";
import { IconComponent } from "@/interfaces/base-widgets.interface";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";
import { RevealWidget } from "@/widget/reveal/reveal.widget";
import { SkeletonLineWidget, SkeletonWidget } from "@/widget/skeleton/skeleton.widget";

export const ListWidget: React.FC<{ children: React.ReactNode }> = ({ children }) => (
	<ul className={listStyles["list-widget"]}>{children}</ul>
);

export const ListItemWidget: React.FC<{
	icon: IconComponent | string;
	iconTone?: "accent" | "dark";
	iconColor?: string;
	iconTextColor?: string;
	image?: string | null;
	title: string;
	text: string;
	side: React.ReactNode;
	isOpen?: boolean;
	isAppearing?: boolean;
	to?: string;
}> = ({ icon: Icon, iconTone = "accent", iconColor, iconTextColor = "#FFFFFF", image, title, text, side, isOpen, isAppearing = false, to }) => {
	const content = (
		<>
			<span
				aria-hidden
				className={clsx(
					listStyles["list-item-widget__icon"],
					{
						[listStyles["list-item-widget__icon--dark"]]: iconTone === "dark"
					}
				)}
				style={iconColor ? { backgroundColor: iconColor, color: iconTextColor } : undefined}
			>
				{image ? (
					<img
						alt=""
						src={image}
						className={listStyles["list-item-widget__image"]}
					/>
				) : typeof Icon === "string" ? (
					<StyledTextWidget
						size="s10"
						weight="w700"
					>
						{Icon}
					</StyledTextWidget>
				) : <Icon size={18} />}
			</span>
			<span className={listStyles["list-item-widget__body"]}>
				<StyledTextWidget
					size="s14"
					weight="w500"
					className={listStyles["list-item-widget__title"]}
				>
					{title}
				</StyledTextWidget>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={listStyles["list-item-widget__text"]}
				>
					{text}
				</StyledTextWidget>
			</span>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={listStyles["list-item-widget__side"]}
			>
				{side}
			</StyledTextWidget>
		</>
	);
	if (to) return (
		<li className={listStyles["list-item-widget-slot"]}>
			<Link
				to={to}
				className={clsx(
					listStyles["list-item-widget"],
					listStyles["list-item-widget--link"]
				)}
			>
				{content}
			</Link>
		</li>
	);
	if (isOpen === undefined) return <li className={listStyles["list-item-widget"]}>{content}</li>;
	return (
		<li className={listStyles["list-item-widget-slot"]}>
			<RevealWidget
				isOpen={isOpen}
				isAppearing={isAppearing}
			>
				<div className={listStyles["list-item-widget"]}>{content}</div>
			</RevealWidget>
		</li>
	);
}

const SKELETON_TITLES = ["52%", "64%", "44%", "58%", "48%", "60%"];
const SKELETON_TEXTS = ["72%", "56%", "80%", "62%", "68%", "50%"];

export const ListSkeletonWidget: React.FC<{ rows: number; side?: number; sideHeight?: number }> = ({ rows, side = 0, sideHeight = 10 }) => (
	<ul className={listStyles["list-widget"]}>
		{Array.from({ length: rows }, (_, index) => (
			<li
				key={index}
				className={listStyles["list-item-widget"]}
			>
				<SkeletonWidget
					width={34}
					height={34}
					rounded="12px"
				/>
				<span className={listStyles["list-item-widget__body"]}>
					<SkeletonLineWidget
						width={SKELETON_TITLES[index % SKELETON_TITLES.length]}
						height={12}
						box={20}
					/>
					<span className={listStyles["list-item-widget__text"]}>
						<SkeletonLineWidget
							width={SKELETON_TEXTS[index % SKELETON_TEXTS.length]}
							box={16}
						/>
					</span>
				</span>
				{side > 0 ? (
					<SkeletonWidget
						width={side}
						height={sideHeight}
						rounded={sideHeight > 14 ? "12px" : "4px"}
					/>
				) : <span />}
			</li>
		))}
	</ul>
);