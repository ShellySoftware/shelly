import clsx from "clsx";
import React, { forwardRef, useId, useRef } from "react";
import { DangerIcon } from "@/assets/icons/iconly/bold";
import { CloseIcon, LoupeIcon } from "@/assets/icons/custom";
import inputStyles from "./input.module.scss";
import { OWNS_ESCAPE_ATTRIBUTE } from "@/hooks/base-widget/escape-layer.use";
import { useAutoHeight, useFocus, useInputErrorMessage } from "@/hooks/base-widget/input.use";
import { InputSearchWidgetProps, InputWidgetProps, TextAreaWidgetProps } from "@/interfaces/base-widgets.interface";
import { ButtonIconWidget } from "@/widget/base-widget/button/button.widget";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

const InputBaseWidget = forwardRef<HTMLInputElement, InputWidgetProps & { isFloating: boolean }>(({
	isFloating, type, name, value, onChange, placeholder, iconRight, autoComplete = "off", inputMode, maxLength, onKeyDown, onFocus, onBlur, isError = false,
	errorMessage, isDisabled = false, isReadOnly = false, isPicker = false
}, ref) => {
	const id = useId();
	const { isFocused, handleFocus, handleBlur } = useFocus(onFocus, onBlur);
	const { visible, internalMessage } = useInputErrorMessage(isError, errorMessage);
	const isLocked = isDisabled || isReadOnly;
	const isLabelUp = (isFocused && !isLocked) || value.length > 0;

	return (
		<div className={inputStyles["input-widget"]}>
			<div
				className={clsx(
					inputStyles["input-widget__field"],
					{
						[inputStyles["input-widget__field--floating"]]: isFloating,
						[inputStyles["input-widget__field--with-icon"]]: !!iconRight,
						[inputStyles["input-widget__field--interactive"]]: !isLocked,
						[inputStyles["input-widget__field--focused"]]: isFocused && !isLocked,
						[inputStyles["input-widget__field--error"]]: isError,
						[inputStyles["input-widget__field--disabled"]]: isDisabled,
						[inputStyles["input-widget__field--read-only"]]: isReadOnly,
						[inputStyles["input-widget__field--picker"]]: isPicker && !isLocked
					}
				)}
			>
				<input
					ref={ref}
					id={id}
					type={type}
					name={name}
					value={value}
					placeholder={isFloating ? undefined : placeholder}
					autoComplete={autoComplete}
					inputMode={inputMode}
					maxLength={maxLength}
					spellCheck={false}
					readOnly={isLocked || isPicker}
					tabIndex={isLocked ? -1 : undefined}
					aria-disabled={isDisabled}
					aria-invalid={isError}
					onChange={onChange}
					onKeyDown={onKeyDown}
					onFocus={handleFocus}
					onBlur={handleBlur}
					onMouseDown={(event) => {
						if (isDisabled) event.preventDefault();
					}}
				/>
				{isFloating && (
					<label
						htmlFor={id}
						className={clsx(
							inputStyles["input-widget__label"],
							{
								[inputStyles["input-widget__label--up"]]: isLabelUp
							}
						)}
					>
						{placeholder}
					</label>
				)}
				{iconRight && (
					<div
						className={inputStyles["input-widget__icon"]}
						onMouseDown={(event) => event.preventDefault()}
					>
						{iconRight}
					</div>
				)}
			</div>
			<div
				aria-live="polite"
				className={clsx(
					inputStyles["input-widget__error"],
					{
						[inputStyles["input-widget__error--visible"]]: visible
					}
				)}
			>
				<DangerIcon
					size={16}
					className={inputStyles["input-widget__error-icon"]}
				/>
				<StyledTextWidget
					as="p"
					size="s14"
					weight="w400"
				>
					{internalMessage}
				</StyledTextWidget>
			</div>
		</div>
	);
});

InputBaseWidget.displayName = "InputBaseWidget";

export const InputSimpleWidget = forwardRef<HTMLInputElement, InputWidgetProps>((props, ref) => (
	<InputBaseWidget
		{...props}
		ref={ref}
		isFloating={false}
	/>
));

InputSimpleWidget.displayName = "InputSimpleWidget";

export const InputFloatingWidget = forwardRef<HTMLInputElement, InputWidgetProps>((props, ref) => (
	<InputBaseWidget
		{...props}
		ref={ref}
		isFloating
	/>
));

InputFloatingWidget.displayName = "InputFloatingWidget";

export const TextAreaWidget = React.memo<TextAreaWidgetProps>(({
	name, value, onChange, placeholder, rows = 6, maxHeight = 480, maxLength, isError = false, errorMessage, isDisabled = false
}) => {
	const { isFocused, handleFocus, handleBlur } = useFocus<HTMLTextAreaElement>();
	const areaRef = useAutoHeight(value, maxHeight);
	const { visible, internalMessage } = useInputErrorMessage(isError, errorMessage);
	
	return (
		<div className={inputStyles["input-widget"]}>
			<div
				className={clsx(
					inputStyles["input-widget__field"],
					inputStyles["input-widget__field--multiline"],
					{
						[inputStyles["input-widget__field--interactive"]]: !isDisabled,
						[inputStyles["input-widget__field--focused"]]: isFocused && !isDisabled,
						[inputStyles["input-widget__field--error"]]: isError,
						[inputStyles["input-widget__field--disabled"]]: isDisabled
					}
				)}
			>
				<textarea
					ref={areaRef}
					name={name}
					value={value}
					placeholder={placeholder}
					rows={rows}
					maxLength={maxLength}
					spellCheck={false}
					readOnly={isDisabled}
					aria-disabled={isDisabled}
					aria-invalid={isError}
					onChange={onChange}
					onFocus={handleFocus}
					onBlur={handleBlur}
				/>
			</div>
			<div
				aria-live="polite"
				className={clsx(
					inputStyles["input-widget__error"],
					{
						[inputStyles["input-widget__error--visible"]]: visible
					}
				)}
			>
				<DangerIcon
					size={16}
					className={inputStyles["input-widget__error-icon"]}
				/>
				<StyledTextWidget
					as="p"
					size="s14"
					weight="w400"
				>
					{internalMessage}
				</StyledTextWidget>
			</div>
		</div>
	);
});

TextAreaWidget.displayName = "TextAreaWidget";

export const InputSearchWidget = React.memo<InputSearchWidgetProps>(({
	value, placeholder, clearLabel, size = "standard", borderRadius = "40px", className, onChange
}) => {
	const inputRef = useRef<HTMLInputElement>(null);

	const clear = () => {
		onChange("");
		inputRef.current?.focus();
	}

	return (
		<label
			className={clsx(
				inputStyles["input-search-widget"],
				inputStyles[`input-search-widget--${size}`],
				{
					[inputStyles["input-search-widget--radius-12px"]]: borderRadius === "12px"
				},
				className
			)}
		>
			<LoupeIcon
				size={16}
				className={inputStyles["input-search-widget__icon"]}
			/>
			<input
				ref={inputRef}
				type="text"
				role="searchbox"
				value={value}
				placeholder={placeholder}
				aria-label={placeholder}
				autoComplete="off"
				spellCheck={false}
				className={inputStyles["input-search-widget__input"]}
				{...{ [OWNS_ESCAPE_ATTRIBUTE]: value ? "" : undefined }}
				onChange={event => onChange(event.target.value)}
				onKeyDown={event => {
					if (event.key !== "Escape" || !value) return;
					event.preventDefault();
					event.stopPropagation();
					onChange("");
				}}
			/>
			<span
				className={clsx(
					inputStyles["input-search-widget__clear"],
					{
						[inputStyles["input-search-widget__clear--visible"]]: !!value
					}
				)}
			>
				<ButtonIconWidget
					icon={CloseIcon}
					label={clearLabel}
					size={16}
					tabIndex={value ? undefined : -1}
					onClick={clear}
				/>
			</span>
		</label>
	);
});

InputSearchWidget.displayName = "InputSearchWidget";