import { TFunction } from "i18next";
import { ProjectPermission } from "@/interfaces/projects.interface";

export const permissionLabel = (t: TFunction, permission: Pick<ProjectPermission, "kind" | "target">): string => t(`projects.permissions.kinds.${permission.kind}`, {
	target: permission.kind === "computer" && permission.target ? t(`projects.permissions.computer.${permission.target}`) : permission.target
});