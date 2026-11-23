import { forwardRef, useImperativeHandle } from "react";
import { useTranslation } from "react-i18next";
import { HideIcon, ShowIcon } from "@/assets/icons/iconly/bold";
import { useSecretReveal } from "@/hooks/base-widget/secret-reveal.use";
import { SecretFieldWidgetProps } from "@/interfaces/base-widgets.interface";
import { ButtonIconWidget } from "@/widget/base-widget/button/button.widget";
import { InputFloatingWidget, InputSimpleWidget } from "@/widget/base-widget/input/input.widget";

export const SecretFieldWidget = forwardRef<HTMLInputElement, SecretFieldWidgetProps>(({
	isFloating = true, autoComplete = "off", ...props
}, ref) => {
	const { t } = useTranslation();
	const { inputRef, isRevealed, toggleReveal } = useSecretReveal();
	const Input = isFloating ? InputFloatingWidget : InputSimpleWidget;

	useImperativeHandle(ref, () => inputRef.current as HTMLInputElement, [inputRef]);

	return (
		<Input
			{...props}
			ref={inputRef}
			type={isRevealed ? "text" : "password"}
			autoComplete={autoComplete}
			iconRight={(
				<ButtonIconWidget
					icon={isRevealed ? ShowIcon : HideIcon}
					label={t(isRevealed ? "secret-field.hide" : "secret-field.show")}
					size={20}
					isDisabled={props.isDisabled}
					onClick={toggleReveal}
				/>
			)}
		/>
	);
});

SecretFieldWidget.displayName = "SecretFieldWidget";
