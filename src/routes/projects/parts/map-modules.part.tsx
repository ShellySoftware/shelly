import clsx from "clsx";
import React from "react";
import { useTranslation } from "react-i18next";
import projectsStyles from "../projects.module.scss";
import { ModuleKind, ProjectModule, ProjectModules } from "@/interfaces/project-map.interface";

const VISIBLE_ROWS = 5;

export interface ModuleColumn {
	frames: { key: string; kinds: ModuleKind[] }[];
}

export const MODULE_COLUMNS: ModuleColumn[] = [
	{ frames: [{ key: "entry", kinds: ["entry"] }, { key: "pages", kinds: ["page"] }] },
	{ frames: [{ key: "routes", kinds: ["route"] }, { key: "jobs", kinds: ["job"] }] },
	{ frames: [{ key: "db", kinds: ["db"] }] },
	{ frames: [{ key: "services", kinds: ["service", "module"] }] },
	{ frames: [{ key: "packages", kinds: ["package"] }] }
];

export const moduleColumnOf = (kind: ModuleKind): number => MODULE_COLUMNS.findIndex(column => column.frames.some(frame => frame.kinds.includes(kind)));

export const linkLabelOf = (kind: string, names: string[], cycle: string): string => {
	const short = names.length > 2 ? `${names.slice(0, 2).join(", ")} +${names.length - 2}` : names.join(", ");
	return kind === "cycle" ? `${short} · ${cycle}` : short;
}

export const callsLabelOf = (names: string[]): string => {
	const byPath = new Map<string, string[]>();
	for (const name of names) {
		const [method, path] = name.split(" ");
		byPath.set(path, [...(byPath.get(path) ?? []), method]);
	}
	const [first, ...rest] = [...byPath].map(([path, methods]) => `${methods.join(" · ")} ${path}`);
	return rest.length > 0 ? `${first} +${rest.length}` : first ?? "";
}

export const touchedBy = (data: ProjectModules, hovered: { module?: string; key?: string } | null) => {
	if (!hovered) return null;
	const links = new Set(data.links.filter(link => {
		if (hovered.module) return link.from === hovered.module || link.to === hovered.module;
		const [file, name] = (hovered.key ?? "").split("#");
		return link.to === file && (link.names.includes(name) || link.names.includes("*"));
	}).map(link => `${link.from}>${link.to}>${link.kind}`));
	const modules = new Set(data.links.filter(link => links.has(`${link.from}>${link.to}>${link.kind}`)).flatMap(link => [link.from, link.to]));
	if (hovered.module) modules.add(hovered.module);
	if (hovered.key) modules.add(hovered.key.split("#")[0]);
	return { links, modules }
}

export const ModuleCard: React.FC<{
	module: ProjectModule;
	isDim: boolean;
	isExpanded: boolean;
	litKey: string | null;
	minHeight?: number;
	cardRef: (element: HTMLDivElement | null) => void;
	onToggle: () => void;
	onHover: (hovered: { module?: string; key?: string } | null) => void;
	onOpen: (file: string, line: number) => void;
}> = ({ module, isDim, isExpanded, litKey, minHeight, cardRef, onToggle, onHover, onOpen }) => {
	const { t } = useTranslation();
	const isPackage = module.kind === "package";
	const rows = isExpanded ? module.rows : module.rows.slice(0, VISIBLE_ROWS);
	const hidden = module.rows.length - VISIBLE_ROWS;

	return (
		<div
			ref={cardRef}
			className={clsx(
				projectsStyles.module,
				projectsStyles[`module--${module.kind}`],
				{
					[projectsStyles["module--dim"]]: isDim,
					[projectsStyles["module--orphan"]]: module.isOrphan
				}
			)}
			style={minHeight ? { minHeight } : undefined}
			onMouseEnter={() => onHover({ module: module.id })}
			onMouseLeave={() => onHover(null)}
		>
			<button
				type="button"
				disabled={isPackage}
				className={projectsStyles.module__head}
				data-map-file={isPackage ? undefined : module.id}
				data-map-line={1}
				onClick={() => onOpen(module.id, 1)}
			>
				<span className={projectsStyles.module__path}>{module.path}</span>
				{module.lines !== null && <span className={projectsStyles.module__lines}>{t("projects.map.modules.lines", { count: module.lines })}</span>}
				<span className={projectsStyles.module__kind}>{t(`projects.map.modules.kinds.${module.kind}`)}</span>
			</button>
			{rows.length > 0 && (
				<ul className={projectsStyles.module__rows}>
					{rows.map((row, index) => (
						<li key={`${row.name}:${index}`}>
							<button
								type="button"
								disabled={row.line === null || isPackage}
								className={clsx(
									projectsStyles.module__row,
									{
										[projectsStyles["module__row--unused"]]: row.isUnused,
										[projectsStyles["module__row--lit"]]: !!row.key && row.key === litKey
									}
								)}
								data-map-file={row.line !== null && !isPackage ? module.id : undefined}
								data-map-line={row.line ?? 1}
								onMouseEnter={() => row.key && onHover({ key: row.key })}
								onMouseLeave={() => row.key && onHover({ module: module.id })}
								onClick={() => row.line !== null && onOpen(module.id, row.line)}
							>
								<span className={projectsStyles.module__name}>{row.name}</span>
								<span className={projectsStyles.module__side}>{row.isUnused ? t("projects.map.modules.unused") : row.side}</span>
							</button>
						</li>
					))}
				</ul>
			)}
			{hidden > 0 && (
				<button
					type="button"
					className={projectsStyles.module__more}
					onClick={onToggle}
				>
					{isExpanded ? t("projects.map.modules.less") : t("projects.map.modules.more", { count: hidden })}
				</button>
			)}
			{module.isOrphan && <span className={projectsStyles.module__warn}>{t("projects.map.modules.orphan")}</span>}
			{isPackage && module.users !== null && <span className={projectsStyles.module__note}>{t("projects.map.modules.users", { count: module.users })}</span>}
		</div>
	);
}

ModuleCard.displayName = "Projects.ModuleCard";