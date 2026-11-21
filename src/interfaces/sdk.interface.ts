import { Localized } from "@/interfaces/localized.interface";
import { PermissionKind } from "@/interfaces/projects.interface";

export interface SdkParameter {
	name: string;
	text: Localized;
}

export interface SdkDoc {
	name: string;
	signature: string;
	summary: Localized;
	parameters: SdkParameter[];
	permission: PermissionKind | null;
	example: string;
}