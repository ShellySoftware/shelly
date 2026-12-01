import clsx from "clsx";
import React from "react";
import buttonStyles from "./button.module.scss";
import { useWholePixelWidth } from "@/hooks/whole-pixel-width.use";
import { ButtonIconWidgetProps, ButtonWidgetProps } from "@/interfaces/base-widgets.interface";
import { LoaderSpinnerWidget } from "@/widget/loader-spinner/loader-spinner.widget";
import { SwapWidget } from "@/widget/animated/swap.widget";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

export const ButtonWidget = React.memo<ButtonWidgetProps>(({
	variant, size = "default", text, borderRadius = "40px", icon: Icon, shortcut, type = "button", form, isDisabled = false, isLoading = false,
	hasPressAnimation = true, onClick
}) => {
	const isBlocked = isDisabled || isLoading;
	const textWidth = useWholePixelWidth<HTMLSpanElement>(`${size}:${text}`, true);

	const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
		if (isBlocked) {
			event.preventDefault();
			return;
		}
		onClick?.();
	}

	return (
		<button
			type={type}
			form={form}
			aria-disabled={isBlocked}
			aria-busy={isLoading}
			className={clsx(
				buttonStyles["button-widget"],
				buttonStyles[`button-widget--${variant}`],
				{
					[buttonStyles["button-widget--small"]]: size === "small",
					[buttonStyles["button-widget--radius-12px"]]: borderRadius === "12px",
					[buttonStyles["button-widget--interactive"]]: !isBlocked,
					[buttonStyles["button-widget--disabled"]]: isDisabled,
					[buttonStyles["button-widget--loading"]]: isLoading,
					[buttonStyles["button-widget--no-press-animation"]]: !hasPressAnimation
				}
			)}
			onClick={handleClick}
		>
			<span className={buttonStyles["button-widget__loader"]}>
				<LoaderSpinnerWidget
					size={size === "small" ? 16 : 20}
					borderWidth={2}
				/>
			</span>
			<span className={buttonStyles["button-widget__inner"]}>
				{Icon && (
					<Icon
						size={size === "small" ? 18 : 24}
						className={buttonStyles["button-widget__icon"]}
					/>
				)}
				<StyledTextWidget
					ref={textWidth.ref}
					size={size === "small" ? "s14" : "s16"}
					weight="w600"
					className={buttonStyles["button-widget__text"]}
				>
					<SwapWidget swapKey={text}>{text}</SwapWidget>
				</StyledTextWidget>
				{shortcut && (
					<kbd className={buttonStyles["button-widget__shortcut"]}>
						<StyledTextWidget
							size="s12"
							weight="w600"
						>
							{shortcut}
						</StyledTextWidget>
					</kbd>
				)}
			</span>
		</button>
	);
});

ButtonWidget.displayName = "ButtonWidget";

export const ButtonIconWidget = React.memo<ButtonIconWidgetProps>(({
	variant = "default", icon: Icon, label, size = 24, tabIndex, isDisabled = false, isLoading = false, isPressed,
	hasPressAnimation = true, className, onClick
}) => {
	const isBlocked = isDisabled || isLoading;

	const handleClick = () => {
		if (isBlocked) return;
		onClick?.();
	}

	return (
		<button
			type="button"
			tabIndex={tabIndex}
			aria-label={label}
			aria-pressed={isPressed}
			aria-disabled={isBlocked}
			aria-busy={isLoading}
			className={clsx(
				buttonStyles["button-icon-widget"],
				buttonStyles[`button-icon-widget--${variant}`],
				className,
				{
					[buttonStyles["button-icon-widget--interactive"]]: !isBlocked,
					[buttonStyles["button-icon-widget--disabled"]]: isDisabled,
					[buttonStyles["button-icon-widget--loading"]]: isLoading,
					[buttonStyles["button-icon-widget--no-press-animation"]]: !hasPressAnimation
				}
			)}
			onClick={handleClick}
		>
			<span
				className={buttonStyles["button-icon-widget__content"]}
				style={{ width: size, height: size }}
			>
				{isLoading && (
					<LoaderSpinnerWidget
						size={size - 4}
						borderWidth={2}
					/>
				)}
				{!isLoading && <Icon size={size} />}
			</span>
		</button>
	);
});

ButtonIconWidget.displayName = "ButtonIconWidget";