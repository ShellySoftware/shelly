import clsx from "clsx";
import React, { forwardRef } from "react";
import { DangerIcon } from "@/assets/icons/iconly/bold";
import verificationCodeStyles from "./verification-code.module.scss";
import { useFocus, useInputErrorMessage } from "@/hooks/base-widget/input.use";
import { useVerificationCode } from "@/hooks/base-widget/verification-code.use";
import { VerificationCodeGroupWidgetProps, VerificationCodeInputWidgetProps } from "@/interfaces/base-widgets.interface";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";

const Cell = forwardRef<HTMLInputElement, VerificationCodeInputWidgetProps>(({
	value, label, onChange, onKeyDown, onPaste, isError = false, isDisabled = false
}, ref) => {
	const { isFocused, handleFocus, handleBlur } = useFocus();

	return (
		<div
			className={clsx(
				verificationCodeStyles["verification-code-widget__cell"],
				{
					[verificationCodeStyles["verification-code-widget__cell--interactive"]]: !isDisabled,
					[verificationCodeStyles["verification-code-widget__cell--focused"]]: isFocused && !isDisabled,
					[verificationCodeStyles["verification-code-widget__cell--error"]]: isError,
					[verificationCodeStyles["verification-code-widget__cell--disabled"]]: isDisabled
				}
			)}
		>
			<input
				ref={ref}
				type="text"
				inputMode="numeric"
				autoComplete="one-time-code"
				value={value}
				aria-label={label}
				aria-invalid={isError}
				readOnly={isDisabled}
				tabIndex={isDisabled ? -1 : undefined}
				onChange={onChange}
				onKeyDown={onKeyDown}
				onPaste={onPaste}
				onFocus={handleFocus}
				onBlur={handleBlur}
			/>
			{!value && !isFocused && <span className={verificationCodeStyles["verification-code-widget__dash"]}>-</span>}
		</div>
	);
});

Cell.displayName = "VerificationCodeGroupWidget.Cell";

export const VerificationCodeGroupWidget = React.memo<VerificationCodeGroupWidgetProps>(({
	name, length = 6, value, onChange, cellLabel, isError = false, errorMessage, isDisabled = false
}) => {
	const { digits, inputRefs, handleDigitChange, handleKeyDown, handlePaste } = useVerificationCode(
		length, name, value, onChange
	);
	const { visible, internalMessage } = useInputErrorMessage(isError, errorMessage);

	return (
		<div className={verificationCodeStyles["verification-code-widget"]}>
			<div className={verificationCodeStyles["verification-code-widget__cells"]}>
				{digits.map((digit, index) => (
					<Cell
						key={index}
						ref={(element) => {
							inputRefs.current[index] = element;
						}}
						value={digit}
						label={cellLabel?.(index + 1, length)}
						onChange={handleDigitChange(index)}
						onKeyDown={handleKeyDown(index)}
						onPaste={handlePaste}
						isError={isError}
						isDisabled={isDisabled}
					/>
				))}
			</div>
			<div
				aria-live="polite"
				className={clsx(
					verificationCodeStyles["verification-code-widget__error"],
					{
						[verificationCodeStyles["verification-code-widget__error--visible"]]: visible
					}
				)}
			>
				<DangerIcon
					size={16}
					className={verificationCodeStyles["verification-code-widget__error-icon"]}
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

VerificationCodeGroupWidget.displayName = "VerificationCodeGroupWidget";