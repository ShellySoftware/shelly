import { Localized } from "@/interfaces/localized.interface";
import { PermissionKind, ProjectLanguage } from "@/interfaces/projects.interface";

export interface SdkParameter {
	name: string;
	text: Localized;
}

export const SDK_MODULES = ["shelly.toml", "@shelly/sdk", "@shelly/sdk/ui", "@shelly/sdk/react", "@shelly/sdk/vue"] as const;
export type SdkModule = typeof SDK_MODULES[number];

export interface SdkDoc {
	module: SdkModule;
	name: string;
	signature: string;
	summary: Localized;
	parameters: SdkParameter[];
	permission: PermissionKind | null;
	example: string;
	variants: Partial<Record<ProjectLanguage, { signature: string; example: string }>>;
	isPlanned: boolean;
}