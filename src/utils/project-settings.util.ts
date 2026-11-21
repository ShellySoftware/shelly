import { SettingField, SettingValue, SettingValues } from "@/interfaces/projects.interface";

export const numberError = (field: SettingField, value: SettingValue | undefined): boolean => (
	field.kind === "number" && (typeof value !== "number" || !Number.isInteger(value) || value < field.min || value > field.max)
);

export const hasErrors = (schema: SettingField[], values: SettingValues): boolean => schema.some(field => numberError(field, values[field.key]));

export const isSame = (first: SettingValues, second: SettingValues): boolean => JSON.stringify(first) === JSON.stringify(second);