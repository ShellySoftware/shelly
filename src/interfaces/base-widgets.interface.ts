import React from "react";

export type IconComponent = React.ComponentType<{ size?: number; className?: string }>;

export type ButtonVariant = "primary" | "premium" | "secondary" | "tertiary" | "danger";
export type ButtonSize = "default" | "small";
export type ControlBorderRadius = "40px" | "12px";
export type ButtonIconVariant = "default" | "secondary" | "tertiary" | "square" | "danger";

export interface ButtonWidgetProps {
	variant: ButtonVariant;
	size?: ButtonSize;
	text: string;
	borderRadius?: ControlBorderRadius;
	icon?: IconComponent;
	shortcut?: string;
	type?: "button" | "submit";
	form?: string;
	isDisabled?: boolean;
	isLoading?: boolean;
	hasPressAnimation?: boolean;
	onClick?: () => void;
}

export interface ButtonIconWidgetProps {
	variant?: ButtonIconVariant;
	icon: IconComponent;
	label: string;
	size?: number;
	tabIndex?: number;
	isDisabled?: boolean;
	isLoading?: boolean;
	isPressed?: boolean;
	hasPressAnimation?: boolean;
	className?: string;
	onClick?: () => void;
}

export interface BarChartBar {
	key: string;
	label: string;
	value: number;
}

export interface BarChartWidgetProps {
	title: string;
	bars: BarChartBar[];
	axis?: [string, string];
	note?: string;
	className?: string;
}

export interface DataTableColumn {
	key: string;
	label: string;
	align?: "start" | "end";
}

export interface DataTableRow {
	key: string;
	cells: React.ReactNode[];
}

export interface DataTableWidgetProps {
	columns: DataTableColumn[];
	rows: DataTableRow[];
	className?: string;
}

export interface PaginationWidgetProps {
	page: number;
	pageCount?: number;
	hasNext: boolean;
	text?: string;
	pageLabel?: (page: number) => string;
	label: string;
	previousLabel: string;
	nextLabel: string;
	isDisabled?: boolean;
	onChange: (page: number) => void;
}

export interface ColorPickerWidgetProps {
	value: string;
	label: string;
	isDisabled?: boolean;
	onChange: (value: string) => void;
}

export interface DatePickerWidgetProps {
	name: string;
	value: string;
	label: string;
	placeholder?: string;
	withTime?: boolean;
	min?: string;
	isError?: boolean;
	errorMessage?: string;
	isDisabled?: boolean;
	onChange: (value: string) => void;
}

export interface InputWidgetProps {
	type: string;
	name: string;
	value: string;
	onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;

	placeholder?: string;
	iconRight?: React.ReactNode;
	autoComplete?: string;
	inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
	maxLength?: number;

	onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
	onFocus?: (event: React.FocusEvent<HTMLInputElement>) => void;
	onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void;

	isError?: boolean;
	errorMessage?: string;
	isDisabled?: boolean;
	isReadOnly?: boolean;
	isPicker?: boolean;
}

export interface SecretFieldWidgetProps extends Omit<InputWidgetProps, "type" | "iconRight" | "isPicker"> {
	isFloating?: boolean;
}

export interface TextAreaWidgetProps {
	name: string;
	value: string;
	onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
	placeholder?: string;
	rows?: number;
	maxHeight?: number;
	maxLength?: number;
	isError?: boolean;
	errorMessage?: string;
	isDisabled?: boolean;
}

export type InputSearchSize = "standard" | "small" | "compact";

export interface InputSearchWidgetProps {
	value: string;
	placeholder: string;
	clearLabel: string;
	size?: InputSearchSize;
	borderRadius?: ControlBorderRadius;
	className?: string;
	onChange: (value: string) => void;
}

export interface DropdownMenuStyle {
	position: "fixed";
	left?: number;
	right?: number;
	top?: number;
	bottom?: number;
	width?: number;
}

export interface SelectOption {
	value: string;
	label: string;
	icon?: React.ReactNode;
}

export interface SelectOptionWidgetProps {
	options: SelectOption[];
	value: string;
	placeholder?: string;
	onChange: (value: string) => void;
	borderRadius?: ControlBorderRadius;
	label?: string;
	isIconOnlyTrigger?: boolean;
	isDisabled?: boolean;
}

export interface ToggleSwitchWidgetProps {
	isChecked: boolean;
	onChange: (isChecked: boolean) => void;
	label?: string;
	isDisabled?: boolean;
}
export interface CheckboxWidgetProps {
	isChecked: boolean;
	onChange: (isChecked: boolean) => void;
	label?: string;
	text?: string;
	isDisabled?: boolean;
}

export interface DropdownMenuHandle {
	openAt: (x: number, y: number, height?: number, isEndAligned?: boolean) => void;
}

export interface DropdownMenuItem {
	label: string;
	onClick: () => void;
	icon?: IconComponent;
	isDanger?: boolean;
	disabledHint?: string;
	isChecked?: boolean;
	isKeptOpen?: boolean;
}

export interface DropdownMenuContent {
	content: React.ReactNode;
}

export interface DropdownMenuDivider {
	divider: true;
}

export type DropdownMenuEntry = DropdownMenuItem | DropdownMenuContent | DropdownMenuDivider;

export interface DropdownMenuWidgetProps {
	trigger?: React.ReactNode;
	items: DropdownMenuEntry[];
	label?: string;
	variant?: "control" | "icon" | "plain";
	borderRadius?: ControlBorderRadius;
	isFullWidth?: boolean;
}

export interface VirtualGridWidgetProps<T> {
	items: readonly T[];
	getKey: (item: T, index: number) => string;
	renderItem: (item: T, index: number) => React.ReactNode;
	minItemWidth?: number;
	columns?: number;
	stretch?: boolean;
	itemHeight?: number | ((itemWidth: number) => number);
	estimatedItemHeight?: number;
	gap?: number;
	rowGap?: number;
	overscan?: number;
	rowClassName?: string;
}

export interface VirtualListWidgetProps<T> {
	items: readonly T[];
	getKey: (item: T) => string;
	renderItem: (item: T, index: number) => React.ReactNode;
	estimateSize: number;
	gap?: number;
	overscan?: number;
}

export interface VerificationCodeInputWidgetProps {
	value: string;
	label?: string;
	onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
	onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
	onPaste?: (event: React.ClipboardEvent<HTMLInputElement>) => void;
	isError?: boolean;
	isDisabled?: boolean;
}

export interface VerificationCodeGroupWidgetProps {
	name: string;
	length?: number;
	value: string;
	onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
	cellLabel?: (position: number, length: number) => string;
	isError?: boolean;
	errorMessage?: string;
	isDisabled?: boolean;
}