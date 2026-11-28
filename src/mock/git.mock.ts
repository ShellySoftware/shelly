import { GitChange, GitCommit, GitCommitFiles, GitDiff, GitOverview, GitStatus, GitSync } from "@/interfaces/git.interface";
import { isGithubConnectedMock } from "@/mock/github.mock";
import { projectMock } from "@/mock/projects.mock";

type MockRepo = { commits: GitCommit[]; files: Record<string, GitChange[]>; changes: GitChange[]; repository: string | null; ahead: number; behind: number; branches: string[]; current: string }

const HOUR = 3_600_000;
const repos = new Map<string, MockRepo>();

const hashOf = (seed: string): string => {
	let value = 2166136261;
	for (const char of seed) value = Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0;
	return Array.from({ length: 5 }, (_, index) => ((value * (index + 7)) >>> 0).toString(16).padStart(8, "0")).join("").slice(0, 40);
}

const sampleRepo = (project: string): MockRepo => {
	const now = Date.now();
	const plan: [string, string[], string, number, GitChange[]][] = [
		["init", [], "Initial version", 240, [{ path: "shelly.config.ts", kind: "added" }, { path: "src/main.ts", kind: "added" }, { path: "package.json", kind: "added" }]],
		["albums", ["init"], "Sort photos into albums by date", 200, [{ path: "src/jobs/albums.ts", kind: "added" }, { path: "src/lib/dates.ts", kind: "added" }]],
		["icloud", ["albums"], "Import from iCloud", 170, [{ path: "src/lib/importers/icloud/index.ts", kind: "added" }]],
		["thumbs", ["albums"], "Make thumbnails in the background", 150, [{ path: "src/jobs/thumbnails.ts", kind: "added" }]],
		["token", ["icloud"], "Refresh the iCloud session token", 120, [{ path: "src/lib/importers/icloud/very-long-session-token-refresh-handler.ts", kind: "added" }]],
		["merge", ["thumbs", "token"], "Merge branch 'icloud'", 96, [{ path: "src/lib/importers/icloud/index.ts", kind: "modified" }]],
		["dupes", ["merge"], "Find duplicates by hash", 30, [{ path: "src/jobs/duplicates.ts", kind: "added" }, { path: "src/lib/hash.ts", kind: "added" }]],
		["ui", ["dupes"], "Share albums by link", 4, [{ path: "src/routes/share.ts", kind: "added" }, { path: "src/main.ts", kind: "modified" }]]
	];
	const hashes = new Map(plan.map(([key]) => [key, hashOf(`${project}:${key}`)]));
	const commits = plan.map(([key, parents, subject, hoursAgo]) => ({
		hash: hashes.get(key) ?? "",
		parents: parents.map(parent => hashes.get(parent) ?? ""),
		author: "Shelly",
		time: now - hoursAgo * HOUR,
		refs: key === "ui" ? ["main"] : key === "token" ? ["icloud"] : [],
		subject
	})).reverse();
	return {
		commits,
		files: Object.fromEntries(plan.map(([key, , , , files]) => [hashes.get(key) ?? "", files])),
		changes: [{ path: "src/main.ts", kind: "modified" }, { path: "src/routes/upload.ts", kind: "added" }],
		repository: null,
		ahead: 0,
		behind: 0,
		branches: ["main", "icloud"],
		current: "main"
	}
}

const repoOf = (project: string): MockRepo => {
	const found = repos.get(project);
	if (found) return found;
	const created = sampleRepo(project);
	repos.set(project, created);
	return created;
}

export const gitStatusMock = (project: string): GitStatus => {
	const repo = repoOf(project);
	return { branch: repo.current, changes: repo.changes, repository: repo.repository, ahead: repo.ahead, behind: repo.behind, isConnected: isGithubConnectedMock() }
}

export const gitSetRepositoryMock = (project: string, repository: string): GitStatus => {
	const repo = repoOf(project);
	repo.repository = repository;
	repo.ahead = repo.commits.length;
	repo.behind = 0;
	return gitStatusMock(project);
}

export const gitPushMock = (project: string): GitStatus => {
	const repo = repoOf(project);
	if (!isGithubConnectedMock()) throw { status: 409, code: "github-not-connected", details: {} };
	if (repo.behind > 0) throw { status: 409, code: "git-rejected", details: {} };
	repo.ahead = 0;
	return gitStatusMock(project);
}

export const gitPullMock = (project: string): GitSync => {
	const repo = repoOf(project);
	if (repo.changes.length > 0) throw { status: 409, code: "git-dirty", details: {} };
	const isUpdated = repo.behind > 0;
	repo.behind = 0;
	return { status: gitStatusMock(project), isUpdated }
}

export const gitLogMock = (project: string): GitCommit[] => repoOf(project).commits;

export const gitCommitFilesMock = (project: string, hash: string): GitCommitFiles => ({ hash, changes: repoOf(project).files[hash] ?? [] });

export const gitCommitMock = (project: string, message: string): GitCommit => {
	const repo = repoOf(project);
	if (repo.changes.length === 0) throw { status: 409, code: "git-nothing-to-commit", details: {} };
	const head = repo.commits[0];
	const commit: GitCommit = {
		hash: hashOf(`${project}:${message}:${Date.now()}`),
		parents: head ? [head.hash] : [],
		author: "Shelly",
		time: Date.now(),
		refs: [repo.current],
		subject: message.split("\n")[0]
	}
	repo.files[commit.hash] = repo.changes;
	repo.commits = [commit, ...repo.commits.map(item => ({ ...item, refs: item.refs.filter(ref => ref !== repo.current) }))];
	repo.changes = [];
	if (repo.repository) repo.ahead++;
	return commit;
}

export const gitOverviewMock = (project: string): GitOverview => {
	const repo = repoOf(project);
	return { status: gitStatusMock(project), commits: repo.commits, branches: repo.branches.map(name => ({ name, isCurrent: name === repo.current })) }
}

export const gitBranchMock = (project: string, action: "create" | "switch" | "delete", name: string): GitOverview => {
	const repo = repoOf(project);
	if (action === "create") {
		if (repo.branches.includes(name)) throw { status: 409, code: "git-branch-exists", details: {} };
		repo.branches = [...repo.branches, name];
		repo.current = name;
		const head = repo.commits[0];
		if (head) head.refs = [...head.refs, name];
	}
	if (action === "switch") {
		if (!repo.branches.includes(name)) throw { status: 404, code: "git-branch-missing", details: {} };
		if (repo.changes.length > 0 && name !== repo.current) throw { status: 409, code: "git-dirty", details: {} };
		repo.current = name;
	}
	if (action === "delete") {
		if (name === repo.current) throw { status: 409, code: "git-branch-current", details: {} };
		if (name === "icloud") throw { status: 409, code: "git-branch-unmerged", details: {} };
		repo.branches = repo.branches.filter(branch => branch !== name);
		repo.commits = repo.commits.map(commit => ({ ...commit, refs: commit.refs.filter(ref => ref !== name) }));
	}
	return gitOverviewMock(project);
}

const olderVersion = (text: string): string => {
	const lines = text.split("\n").filter((_, index) => index % 6 !== 4);
	return [...lines.slice(0, 2), "const legacy = storage.volume(\"old\");", "", ...lines.slice(2)].join("\n");
}

export const gitDiffMock = (project: string, path: string, ref: string): GitDiff => {
	const current = projectMock(project).files.find(file => file.path === path);
	if (current?.encoding) return { path, ref, before: null, after: null, isBinary: true }
	const after = current?.content ?? `export const ${path.split("/").pop()?.replace(/\W/g, "_") ?? "file"} = true;\n`;
	const kind = (ref === "work" ? repoOf(project).changes : repoOf(project).files[ref] ?? []).find(change => change.path === path)?.kind;
	if (kind === "added") return { path, ref, before: null, after, isBinary: false }
	if (kind === "deleted") return { path, ref, before: after, after: null, isBinary: false }
	return { path, ref, before: olderVersion(after), after, isBinary: false }
}