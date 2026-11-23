import clsx from "clsx";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import { CameraIcon, ChatIcon, FolderIcon, GlobeIcon, PaperIcon, VolumeUpIcon } from "@/assets/icons/iconly/bold";
import { ChevronDownIcon, ExternalIcon, PlusIcon } from "@/assets/icons/custom";
import projectsStyles from "./projects.module.scss";
import { dialogApi } from "@/api/dialog.api";
import { projectsApi } from "@/api/projects.api";
import { useAppliedTheme } from "@/hooks/applied-theme.use";
import { ProjectIcon } from "@/interfaces/overview.interface";
import { Project, ProjectDomain, ProjectEndpoint, ProjectPermission, ProjectTab, SettingField, SettingValue } from "@/interfaces/projects.interface";
import {
	ButtonWidget, CardWidget, InputSimpleWidget, SecretFieldWidget, SegmentedControlWidget, SelectOptionWidget, SkeletonHeadingWidget, SkeletonRowsWidget, SkeletonWidget,
	StyledTextWidget, TagWidget, ToggleSwitchWidget, TooltipWidget
} from "@/widget";
import { formatDays, formatRelative, pickLocalized } from "@/utils/format.util";
import { PROTECTED_FILES, fileRows, projectInterface } from "@/utils/project-code.util";
import { numberError } from "@/utils/project-settings.util";

const PROJECT_ICONS = { folder: FolderIcon, camera: CameraIcon, bot: ChatIcon, music: VolumeUpIcon, globe: GlobeIcon } satisfies Record<ProjectIcon, unknown>;

const Logo: React.FC<{ project: Project; size: number }> = ({ project, size }) => {
	const Icon = PROJECT_ICONS[project.icon];
	const logo = project.siteLogo ?? project.customLogo;

	return logo ? (
		<img
			alt=""
			src={logo}
			className={projectsStyles.logo}
		/>
	) : <Icon size={size} />;
}

Logo.displayName = "Projects.Logo";

const List: React.FC<{ projects: Project[]; tab: ProjectTab }> = ({ projects, tab }) => {
	const { t, i18n } = useTranslation();

	return (
		<CardWidget className={projectsStyles.list}>
			<nav
				aria-label={t("projects.list")}
				className={projectsStyles.list__items}
			>
				{projects.map(project => (
					<NavLink
						key={project.id}
						to={tab === "settings" ? `/projects/${project.id}` : `/projects/${project.id}/${tab}`}
						className={({ isActive }) => clsx(
							projectsStyles.list__item,
							{
								[projectsStyles["list__item--active"]]: isActive
							}
						)}
					>
						<span
							aria-hidden
							className={projectsStyles.list__icon}
						>
							<Logo
								project={project}
								size={16}
							/>
						</span>
						<StyledTextWidget
							size="s14"
							weight="w500"
							className={projectsStyles.list__name}
						>
							{pickLocalized(project.name, i18n.language)}
						</StyledTextWidget>
						<span
							title={t(project.isRunning ? "projects.running" : "projects.stopped")}
							className={clsx(
								projectsStyles.list__state,
								{
									[projectsStyles["list__state--running"]]: project.isRunning
								}
							)}
						/>
					</NavLink>
				))}
			</nav>
		</CardWidget>
	);
}

List.displayName = "Projects.List";

const Field: React.FC<{ field: SettingField; value: SettingValue | undefined; volumes: string[]; onChange: (value: SettingValue) => void }> = ({
	field, value, volumes, onChange
}) => {
	const { t, i18n } = useTranslation();
	const language = i18n.language;
	const label = pickLocalized(field.label, language);

	const control = (() => {
		switch (field.kind) {
			case "volume":
				return (
					<SelectOptionWidget
						label={label}
						options={volumes.map(volume => ({ value: volume, label: volume }))}
						value={String(value ?? "")}
						onChange={onChange}
					/>
				);
			case "number":
				return (
					<InputSimpleWidget
						type="number"
						name={field.key}
						inputMode="numeric"
						value={typeof value === "number" && !Number.isNaN(value) ? String(value) : ""}
						iconRight={(
							<StyledTextWidget
								size="s14"
								weight="w400"
								className={projectsStyles.field__unit}
							>
								{pickLocalized(field.unit, language)}
							</StyledTextWidget>
						)}
						isError={numberError(field, value)}
						errorMessage={numberError(field, value) ? t("projects.settings.range", { min: field.min, max: field.max }) : undefined}
						onChange={event => onChange(event.target.value === "" ? Number.NaN : Number(event.target.value))}
					/>
				);
			case "toggle":
				return (
					<span className={projectsStyles.field__toggle}>
						<ToggleSwitchWidget
							label={label}
							isChecked={value === true}
							onChange={onChange}
						/>
					</span>
				);
			case "choice":
				return (
					<SelectOptionWidget
						label={label}
						options={field.options.map(option => ({ value: option.value, label: pickLocalized(option.label, language) }))}
						value={String(value ?? "")}
						onChange={onChange}
					/>
				);
			case "folders":
				return (
					<span className={projectsStyles.field__folders}>
						<StyledTextWidget
							size="s14"
							weight="w400"
							className={projectsStyles.field__list}
						>
							{Array.isArray(value) && value.length > 0 ? value.join(", ") : t("projects.settings.no-folders")}
						</StyledTextWidget>
						<TooltipWidget text={t("projects.settings.folders-soon")}>
							<ButtonWidget
								variant="secondary"
								size="small"
								borderRadius="12px"
								text={t("projects.settings.change")}
								isDisabled
							/>
						</TooltipWidget>
					</span>
				);
			case "secret":
				return (
					<SecretFieldWidget
						isFloating={false}
						name={field.key}
						autoComplete="off"
						placeholder={t("projects.settings.secret")}
						value={String(value ?? "")}
						onChange={event => onChange(event.target.value)}
					/>
				);
		}
	})();

	return (
		<div className={projectsStyles.field}>
			<span className={projectsStyles.field__text}>
				<StyledTextWidget
					size="s14"
					weight="w500"
				>
					{label}
				</StyledTextWidget>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={projectsStyles.field__hint}
				>
					{pickLocalized(field.hint, language)}
				</StyledTextWidget>
			</span>
			<div className={projectsStyles.field__control}>{control}</div>
		</div>
	);
}

Field.displayName = "Projects.Field";

const Row: React.FC<{ title: React.ReactNode; text: string; side: React.ReactNode; isMonospace?: boolean; isTextMonospace?: boolean }> = ({
	title, text, side, isMonospace = false, isTextMonospace = false
}) => (
	<div className={projectsStyles.row}>
		<span className={projectsStyles.row__body}>
			<StyledTextWidget
				size="s14"
				weight="w500"
				className={clsx(
					projectsStyles.row__title,
					{
						[projectsStyles["row__title--monospace"]]: isMonospace
					}
				)}
			>
				{title}
			</StyledTextWidget>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={clsx(
					projectsStyles.row__text,
					{
						[projectsStyles["row__text--monospace"]]: isTextMonospace
					}
				)}
			>
				{text}
			</StyledTextWidget>
		</span>
		<span className={projectsStyles.row__side}>{side}</span>
	</div>
);

Row.displayName = "Projects.Row";

const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
	<StyledTextWidget
		size="s12"
		weight="w400"
		className={projectsStyles.note}
	>
		{children}
	</StyledTextWidget>
);

Note.displayName = "Projects.Note";

const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
	<StyledTextWidget
		size="s14"
		weight="w400"
		className={projectsStyles.empty}
	>
		{children}
	</StyledTextWidget>
);

Empty.displayName = "Projects.Empty";

const PUBLIC_EXAMPLE = `import { defineProject, allow } from "@shelly/sdk";

export default defineProject({
	permissions: [allow.public()]
});`;

const Interface: React.FC<{
	project: Project;
	isSwitching: boolean;
	onSite: (isPublic: boolean) => void;
	onSiteFiles: (isOpen: boolean) => void;
	onEditor: () => void;
}> = ({ project, isSwitching, onSite, onSiteFiles, onEditor }) => {
	const { t, i18n } = useTranslation();
	const [reloads, setReloads] = useState(0);
	const [loaded, setLoaded] = useState(-1);
	const [address, setAddress] = useState<{ project: string; url: string | null } | null>(null);
	const [copied, setCopied] = useState(false);
	const [isExampleCopied, setIsExampleCopied] = useState(false);
	const siteAddress = project.site.addresses[0] ?? null;
	const asksPublic = project.permissions.some(permission => permission.kind === "public");
	const frameRef = useRef<HTMLIFrameElement>(null);
	const theme = useAppliedTheme();
	const language = i18n.language.startsWith("ru") ? "ru" : "en";
	const page = projectInterface(project);
	const opened = address?.project === project.id ? address : null;
	const source = opened?.url ? `${opened.url}?${new URLSearchParams({ theme, language })}` : null;
	const fallback = opened && !opened.url ? page : null;

	useEffect(() => {
		if (!project.isRunning) return;
		let isActive = true;
		let openedUrl: string | null = null;
		void projectsApi.openPage(project.id).then(url => {
			if (!isActive) {
				if (url) projectsApi.closePage(url);
				return;
			}
			openedUrl = url;
			setAddress({ project: project.id, url });
		});
		return () => {
			isActive = false;
			if (openedUrl) projectsApi.closePage(openedUrl);
		}
	}, [project.id, project.isRunning]);

	useEffect(() => {
		frameRef.current?.contentWindow?.postMessage({ type: "shelly:app", theme, language }, "*");
	}, [theme, language]);

	return (
		<CardWidget
			title={t("projects.interface.title")}
			className={projectsStyles.projects__wide}
			action={(
				<div className={projectsStyles.frame__actions}>
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						icon={ExternalIcon}
						text={t("projects.interface.browser")}
						isDisabled={!project.isRunning}
						onClick={() => void projectsApi.openInBrowser(project.id, theme, language).catch(() => undefined)}
					/>
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						text={t("projects.interface.reload")}
						isDisabled={!project.isRunning}
						onClick={() => setReloads(current => current + 1)}
					/>
				</div>
			)}
		>
			{project.isRunning && (!opened || source || fallback) ? (
				<div className={projectsStyles.frame}>
					{(loaded !== reloads || !opened) && (
						<SkeletonWidget
							rounded="12px"
							className={projectsStyles.frame__skeleton}
						/>
					)}
					{opened && (
						<iframe
							key={reloads}
							ref={frameRef}
							title={t("projects.interface.frame", { name: pickLocalized(project.name, i18n.language) })}
							sandbox="allow-scripts allow-forms"
							allow="fullscreen; autoplay"
							{...(source ? { src: source } : { srcDoc: fallback ?? "" })}
							className={clsx(
								projectsStyles.frame__page,
								{
									[projectsStyles["frame__page--loaded"]]: loaded === reloads
								}
							)}
							onLoad={() => setLoaded(reloads)}
						/>
					)}
				</div>
			) : <Empty>{t("projects.interface.stopped")}</Empty>}
			<div className={projectsStyles.rows}>
				<Row
					title={t("projects.site.title")}
					text={project.site.isPublic && siteAddress ? siteAddress : t(asksPublic ? "projects.site.closed" : "projects.site.not-declared")}
					isTextMonospace={project.site.isPublic && !!siteAddress}
					side={(
						<>
							{project.site.isPublic && siteAddress && (
								<>
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										text={t(copied ? "projects.site.copied" : "projects.site.copy")}
										onClick={() => void navigator.clipboard.writeText(siteAddress).then(() => {
											setCopied(true);
											setTimeout(() => setCopied(false), 1500);
										})}
									/>
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										icon={ExternalIcon}
										text={t("projects.site.open")}
										onClick={() => void projectsApi.openSite(siteAddress).catch(() => undefined)}
									/>
								</>
							)}
							{!asksPublic && !project.site.isPublic ? (
								<ToggleSwitchWidget
									label={t("projects.site.title")}
									isChecked={false}
									isDisabled
									onChange={() => undefined}
								/>
							) : (
								<ToggleSwitchWidget
									label={t("projects.site.title")}
									isChecked={project.site.isPublic}
									isDisabled={isSwitching}
									onChange={onSite}
								/>
							)}
						</>
					)}
				/>
				{project.site.isPublic && (
					<Row
						title={t("projects.site.files")}
						text={t(project.site.areFilesOpen ? "projects.site.files-open" : "projects.site.files-closed")}
						side={(
							<>
								{project.site.areFilesOpen && <TagWidget tone="warning">{t("projects.site.files-tag")}</TagWidget>}
								<ToggleSwitchWidget
									label={t("projects.site.files")}
									isChecked={project.site.areFilesOpen}
									isDisabled={isSwitching}
									onChange={onSiteFiles}
								/>
							</>
						)}
					/>
				)}
			</div>
			{!asksPublic && !project.site.isPublic && (
				<div className={projectsStyles.site__help}>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={projectsStyles.row__text}
					>
						{t("projects.site.declare-hint")}
					</StyledTextWidget>
					<pre className={projectsStyles.schema}>{PUBLIC_EXAMPLE}</pre>
					<div className={projectsStyles.site__actions}>
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t(isExampleCopied ? "projects.site.copied" : "projects.site.copy-example")}
							onClick={() => void navigator.clipboard.writeText("allow.public()").then(() => {
								setIsExampleCopied(true);
								setTimeout(() => setIsExampleCopied(false), 1500);
							})}
						/>
						<ButtonWidget
							variant="primary"
							size="small"
							borderRadius="12px"
							icon={ExternalIcon}
							text={t("projects.site.to-editor")}
							onClick={onEditor}
						/>
					</div>
				</div>
			)}
			<Note>{t(project.site.isPublic ? "projects.site.note" : "projects.interface.note")}</Note>
		</CardWidget>
	);
}

Interface.displayName = "Projects.Interface";

const Code: React.FC<{ project: Project; onOpen: () => void }> = ({ project, onOpen }) => {
	const { t } = useTranslation();
	const [closed, setClosed] = useState<string[]>([]);

	return (
		<CardWidget
			title={t("projects.code.title")}
			action={(
				<ButtonWidget
					variant="primary"
					size="small"
					borderRadius="12px"
					icon={ExternalIcon}
					text={t("projects.code.open")}
					onClick={onOpen}
				/>
			)}
		>
			<div className={projectsStyles.tree}>
				{fileRows(project.files.map(file => file.path), closed).map(row => {
					const indent = { paddingLeft: `calc(var(--spacing-small) + ${row.depth} * var(--spacing-extra-large))` }
					if (row.kind === "folder") {
						const isClosed = closed.includes(row.path);
						return (
							<button
								key={`${row.path}/`}
								type="button"
								aria-expanded={!isClosed}
								className={clsx(
									projectsStyles.tree__row,
									projectsStyles["tree__row--folder"]
								)}
								style={indent}
								onClick={() => setClosed(current => (isClosed ? current.filter(item => item !== row.path) : [...current, row.path]))}
							>
								<ChevronDownIcon
									size={12}
									className={clsx(
										projectsStyles.tree__chevron,
										{
											[projectsStyles["tree__chevron--closed"]]: isClosed
										}
									)}
								/>
								<FolderIcon size={16} />
								<span className={projectsStyles.tree__name}>{row.name}</span>
							</button>
						);
					}
					return (
						<div
							key={row.path}
							className={projectsStyles.tree__row}
							style={indent}
						>
							<span className={projectsStyles.tree__chevron} />
							<PaperIcon size={16} />
							<span className={projectsStyles.tree__name}>{row.name}</span>
							<StyledTextWidget
								size="s12"
								weight="w400"
								className={projectsStyles.tree__text}
							>
								{t("projects.code.lines", { count: project.files.find(file => file.path === row.path)?.content.split("\n").length ?? 0 })}
							</StyledTextWidget>
							{PROTECTED_FILES.includes(row.path) && <TagWidget tone="neutral">{t("projects.code.required")}</TagWidget>}
						</div>
					);
				})}
			</div>
			<Note>{t("projects.code.note")}</Note>
		</CardWidget>
	);
}

Code.displayName = "Projects.Code";

const Api: React.FC<{ endpoints: ProjectEndpoint[]; canBePublic: boolean; onChange: (endpoint: ProjectEndpoint, isPublic: boolean) => void }> = ({
	endpoints, canBePublic, onChange
}) => {
	const { t, i18n } = useTranslation();

	return (
		<CardWidget title={t("projects.api.title")}>
			{endpoints.length > 0 ? (
				<div className={projectsStyles.rows}>
					{endpoints.map(endpoint => {
						const isLocked = !canBePublic && !endpoint.isPublic;
						const toggle = (
							<ToggleSwitchWidget
								label={t("projects.api.make-public", { path: endpoint.path })}
								isChecked={endpoint.isPublic}
								isDisabled={isLocked}
								onChange={isPublic => onChange(endpoint, isPublic)}
							/>
						);
						return (
							<Row
								key={endpoint.id}
								isMonospace
								title={(
									<>
										<span className={projectsStyles.row__method}>{endpoint.method ?? "WS"}</span>
										{endpoint.path}
									</>
								)}
								text={t("projects.api.requests", { count: endpoint.requestsToday, formatted: new Intl.NumberFormat(i18n.language).format(endpoint.requestsToday) })}
								side={(
									<>
										<TagWidget tone={endpoint.isPublic ? "warning" : "neutral"}>{t(endpoint.isPublic ? "projects.api.public" : "projects.api.private")}</TagWidget>
										{isLocked ? <TooltipWidget text={t("projects.api.needs-permission")}>{toggle}</TooltipWidget> : toggle}
									</>
								)}
							/>
						);
					})}
				</div>
			) : <Empty>{t("projects.api.empty")}</Empty>}
			<Note>{t("projects.api.note")}</Note>
		</CardWidget>
	);
}

Api.displayName = "Projects.Api";

const Domains: React.FC<{
	domains: ProjectDomain[];
	canAdd: boolean;
	removing: string | null;
	onAdd: () => void;
	onRecord: (domain: ProjectDomain) => void;
	onRemove: (domain: ProjectDomain) => void;
}> = ({ domains, canAdd, removing, onAdd, onRecord, onRemove }) => {
	const { t, i18n } = useTranslation();
	const add = (
		<ButtonWidget
			variant="secondary"
			size="small"
			borderRadius="12px"
			icon={PlusIcon}
			text={t("projects.domains.add")}
			isDisabled={!canAdd}
			onClick={onAdd}
		/>
	);

	return (
		<CardWidget
			title={t("projects.domains.title")}
			action={canAdd ? add : <TooltipWidget text={t("projects.domains.needs-permission")}>{add}</TooltipWidget>}
		>
			{domains.length > 0 ? (
				<div className={projectsStyles.rows}>
					{domains.map(domain => (
						<Row
							key={domain.name}
							isMonospace
							title={domain.name}
							text={t("projects.domains.added", { time: formatRelative(domain.addedAt, i18n.language) })}
							side={(
								<>
									<TagWidget
										tone={domain.state === "active" ? "success" : "warning"}
										hasDot
									>
										{t(`projects.domains.states.${domain.state}`)}
									</TagWidget>
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										text={t("projects.domains.record.open")}
										onClick={() => onRecord(domain)}
									/>
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										text={t("projects.domains.remove")}
										isLoading={removing === domain.name}
										isDisabled={removing !== null && removing !== domain.name}
										onClick={() => onRemove(domain)}
									/>
								</>
							)}
						/>
					))}
				</div>
			) : <Empty>{t("projects.domains.empty")}</Empty>}
			<Note>{t("projects.domains.note")}</Note>
		</CardWidget>
	);
}

Domains.displayName = "Projects.Domains";

const Logs: React.FC<{ logs: Project["logs"] }> = ({ logs }) => {
	const { t, i18n } = useTranslation();
	const [filter, setFilter] = useState<"all" | "problems">("all");
	const lines = filter === "all" ? logs : logs.filter(line => line.level !== "info");
	const time = new Intl.DateTimeFormat(i18n.language, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });

	return (
		<CardWidget
			title={t("projects.logs.title")}
			action={(
				<SegmentedControlWidget
					label={t("projects.logs.filter")}
					options={[{ value: "all", label: t("projects.logs.all") }, { value: "problems", label: t("projects.logs.problems") }]}
					value={filter}
					onChange={setFilter}
				/>
			)}
		>
			{lines.length > 0 ? (
				<div
					data-selectable
					className={projectsStyles.logs}
				>
					{lines.map(line => (
						<div
							key={line.id}
							className={clsx(
								projectsStyles.log,
								projectsStyles[`log--${line.level}`]
							)}
						>
							<span className={projectsStyles.log__time}>{time.format(line.time)}</span>
							<span className={projectsStyles.log__level}>{t(`projects.logs.levels.${line.level}`)}</span>
							<span className={projectsStyles.log__text}>{line.text}</span>
						</div>
					))}
				</div>
			) : <Empty>{t("projects.logs.empty")}</Empty>}
			<Note>{t("projects.logs.note")}</Note>
		</CardWidget>
	);
}

Logs.displayName = "Projects.Logs";

const SETTINGS_EXAMPLE = `settings: {
  volume: setting.volume(),
  enabled: setting.toggle()
}`;

const PERMISSIONS_EXAMPLE = `permissions: [
  allow.volume("tank/files"),
  allow.notifications()
]`;

const Schema: React.FC<{ source: string; note: string; title?: string }> = ({ source, note, title }) => {
	const { t } = useTranslation();

	return (
		<div className={projectsStyles.code}>
			<StyledTextWidget
				size="s12"
				weight="w600"
			>
				{title ?? t("projects.schema.title")}
			</StyledTextWidget>
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={projectsStyles.row__text}
			>
				{note}
			</StyledTextWidget>
			<pre className={projectsStyles.schema}>{source}</pre>
		</div>
	);
}

Schema.displayName = "Projects.Schema";

const Permissions: React.FC<{
	permissions: ProjectPermission[];
	source: string;
	onChange: (permission: ProjectPermission, isGranted: boolean) => void;
	onInterface: () => void;
}> = ({ permissions, source, onChange, onInterface }) => {
	const { t } = useTranslation();

	return (
		<CardWidget title={t("projects.permissions.title")}>
			{permissions.length === 0 && (
				<>
					<Empty>{t("projects.permissions.empty")}</Empty>
					<Schema
						source={PERMISSIONS_EXAMPLE}
						title={t("projects.schema.how-title")}
						note={t("projects.schema.how-permissions")}
					/>
				</>
			)}
			<div className={projectsStyles.rows}>
				{permissions.map(permission => (
					<Row
						key={permission.key}
						title={t(`projects.permissions.kinds.${permission.kind}`, { target: permission.target })}
						text={t(permission.kind === "public" ? "projects.permissions.public-elsewhere" : `projects.permissions.hints.${permission.kind}`)}
						side={permission.kind === "public" ? (
							<ButtonWidget
								variant="secondary"
								size="small"
								borderRadius="12px"
								text={t("projects.permissions.to-interface")}
								onClick={onInterface}
							/>
						) : (
							<ToggleSwitchWidget
								label={t(`projects.permissions.kinds.${permission.kind}`, { target: permission.target })}
								isChecked={permission.isGranted}
								onChange={isGranted => onChange(permission, isGranted)}
							/>
						)}
					/>
				))}
			</div>
			{permissions.length > 0 && (
				<Schema
					source={source}
					note={t("projects.schema.permissions-note")}
				/>
			)}
			<Note>{t("projects.permissions.note")}</Note>
		</CardWidget>
	);
}

Permissions.displayName = "Projects.Permissions";

const Status: React.FC<{
	project: Project;
	volume: string | null;
	busy: "start" | "stop" | "restart" | "logo" | null;
	onRun: (isRunning: boolean) => void;
	onRestart: () => void;
	onLogo: (logo: string | null) => void;
	onDelete: () => void;
}> = ({ project, volume, busy, onRun, onRestart, onLogo, onDelete }) => {
	const { t, i18n } = useTranslation();
	const fileRef = useRef<HTMLInputElement>(null);
	const [isTooBig, setIsTooBig] = useState(false);

	const pickLogo = async () => {
		const picked = await dialogApi.pickImage(t("projects.logo.pick-title"), t("projects.logo.pick-filter"), 256 * 1024).catch(() => null);
		if (!picked) return;
		setIsTooBig(!picked.dataUrl);
		if (picked.dataUrl) onLogo(picked.dataUrl);
	}

	const pick = (file: File | undefined) => {
		if (!file) return;
		setIsTooBig(file.size > 256 * 1024);
		if (file.size > 256 * 1024) return;
		const reader = new FileReader();
		reader.onload = () => typeof reader.result === "string" && onLogo(reader.result);
		reader.readAsDataURL(file);
	}

	const upload = (
		<ButtonWidget
			variant="secondary"
			size="small"
			borderRadius="12px"
			text={t("projects.logo.upload")}
			isLoading={busy === "logo"}
			isDisabled={!!project.siteLogo || (busy !== null && busy !== "logo")}
			onClick={() => (dialogApi.isAvailable() ? void pickLogo() : fileRef.current?.click())}
		/>
	);

	const rows: [string, string][] = [
		[t("projects.status.state"), t(project.isRunning ? "projects.running" : "projects.stopped")],
		[t("projects.status.uptime"), project.isRunning && project.startedAt ? formatDays(Date.now() - project.startedAt, i18n.language) : "—"],
		[t("projects.status.version"), project.version]
	];
	if (volume) rows.push([t("projects.status.volume"), volume]);

	return (
		<CardWidget title={t("projects.status.title")}>
			<div className={projectsStyles.badge}>
				<span
					aria-hidden
					className={projectsStyles.badge__icon}
				>
					<Logo
						project={project}
						size={22}
					/>
				</span>
				<span className={projectsStyles.badge__body}>
					<StyledTextWidget
						size="s14"
						weight="w500"
					>
						{t("projects.logo.title")}
					</StyledTextWidget>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={clsx(
							projectsStyles.badge__text,
							{
								[projectsStyles["badge__text--error"]]: isTooBig
							}
						)}
					>
						{isTooBig ? t("projects.logo.too-big") : t(`projects.logo.${project.siteLogo ? "site" : project.customLogo ? "custom" : "standard"}`)}
					</StyledTextWidget>
				</span>
				<input
					ref={fileRef}
					hidden
					type="file"
					accept="image/png,image/svg+xml,image/x-icon,image/vnd.microsoft.icon,image/jpeg,image/webp"
					onChange={event => {
						pick(event.target.files?.[0]);
						event.target.value = "";
					}}
				/>
			</div>
			<div className={projectsStyles.badge__actions}>
				{project.siteLogo ? <TooltipWidget text={t("projects.logo.locked")}>{upload}</TooltipWidget> : upload}
				<ButtonWidget
					variant="secondary"
					size="small"
					borderRadius="12px"
					text={t("projects.logo.remove")}
					isDisabled={!!project.siteLogo || !project.customLogo || busy !== null}
					onClick={() => {
						setIsTooBig(false);
						onLogo(null);
					}}
				/>
			</div>
			<div className={projectsStyles.status}>
				{rows.map(([label, value]) => (
					<div
						key={label}
						className={projectsStyles.status__row}
					>
						<StyledTextWidget
							size="s14"
							weight="w400"
							className={projectsStyles.status__label}
						>
							{label}
						</StyledTextWidget>
						<StyledTextWidget
							size="s14"
							weight="w500"
						>
							{value}
						</StyledTextWidget>
					</div>
				))}
			</div>
			<div className={projectsStyles.status__actions}>
				{project.isRunning ? (
					<ButtonWidget
						variant="secondary"
						borderRadius="12px"
						text={t("projects.status.stop")}
						isLoading={busy === "stop"}
						isDisabled={busy !== null && busy !== "stop"}
						onClick={() => onRun(false)}
					/>
				) : (
					<ButtonWidget
						variant="primary"
						borderRadius="12px"
						text={t("projects.status.start")}
						isLoading={busy === "start"}
						isDisabled={busy !== null && busy !== "start"}
						onClick={() => onRun(true)}
					/>
				)}
				<ButtonWidget
					variant="secondary"
					borderRadius="12px"
					text={t("projects.status.restart")}
					isLoading={busy === "restart"}
					isDisabled={!project.isRunning || (busy !== null && busy !== "restart")}
					onClick={onRestart}
				/>
				<ButtonWidget
					variant="tertiary"
					borderRadius="12px"
					text={t("projects.delete.button")}
					isDisabled={busy !== null}
					onClick={onDelete}
				/>
			</div>
		</CardWidget>
	);
}

Status.displayName = "Projects.Status";

const TabsSkeleton: React.FC = () => (
	<div className={projectsStyles.projects__tabs}>
		<SkeletonWidget
			width={640}
			height={46}
			rounded="12px"
		/>
	</div>
);

TabsSkeleton.displayName = "Projects.TabsSkeleton";

const DetailSkeleton: React.FC = () => (
	<>
		<CardWidget>
			<SkeletonHeadingWidget action={84} />
			<SkeletonRowsWidget
				rows={5}
				side={260}
				gap={28}
			/>
		</CardWidget>
		<div className={projectsStyles.projects__side}>
			<CardWidget>
				<SkeletonHeadingWidget width={80} />
				<SkeletonRowsWidget
					rows={1}
					icon={44}
				/>
				<SkeletonRowsWidget
					rows={4}
					lines={1}
					side={70}
					gap={12}
				/>
				<SkeletonWidget
					height={46}
					rounded="12px"
				/>
			</CardWidget>
		</div>
	</>
);

DetailSkeleton.displayName = "Projects.DetailSkeleton";

const Skeleton: React.FC = () => (
	<>
		<TabsSkeleton />
		<div className={projectsStyles.projects__grid}>
			<CardWidget>
				<SkeletonRowsWidget
					rows={4}
					icon={28}
					lines={1}
					gap={16}
				/>
			</CardWidget>
			<DetailSkeleton />
		</div>
	</>
);

Skeleton.displayName = "Projects.Skeleton";

const SettingsEmpty: React.FC = () => {
	const { t } = useTranslation();

	return (
		<>
			<Empty>{t("projects.settings.empty")}</Empty>
			<Schema
				source={SETTINGS_EXAMPLE}
				title={t("projects.schema.how-title")}
				note={t("projects.schema.how-settings")}
			/>
		</>
	);
}

SettingsEmpty.displayName = "Projects.SettingsEmpty";

export const Projects = { Logo, List, Field, Row, Note, Empty, Interface, Code, Api, Domains, Logs, Permissions, Status, Schema, SettingsEmpty, TabsSkeleton, DetailSkeleton, Skeleton }