import { GithubAccount, GithubLogin, GithubLoginState, GithubRepository } from "@/interfaces/github.interface";
import { Project } from "@/interfaces/projects.interface";
import { projectMock } from "@/mock/projects.mock";

const DAY = 86_400_000;
const AVATAR = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#2F80ED"/><circle cx="20" cy="16" r="7" fill="#fff"/><path d="M7 38c2-8 8-12 13-12s11 4 13 12z" fill="#fff"/></svg>')}`;
const LOGIN_DELAY_MS = 6_000;

let account: GithubAccount | null = "__previewGithub" in window ? { login: "owner", name: "Owner", avatarUrl: AVATAR } : null;
let loginStartedAt = 0;

const repositories: GithubRepository[] = [
	{ fullName: "owner/photos", isPrivate: true, defaultBranch: "main", updatedAt: Date.now() - DAY, description: "Photos from the phone, sorted by date" },
	{ fullName: "owner/recipes", isPrivate: false, defaultBranch: "main", updatedAt: Date.now() - 3 * DAY, description: "Family recipes" },
	{ fullName: "ShellySoftware/example-notes", isPrivate: false, defaultBranch: "main", updatedAt: Date.now() - 12 * DAY, description: "A Shelly project to start from" }
];

export const githubAccountMock = (): GithubAccount | null => account;

export const githubStartLoginMock = (): GithubLogin => {
	loginStartedAt = Date.now();
	return { loginId: "mock", userCode: "WDJB-MJHT", verificationUri: "https://github.com/login/device", expiresAt: Date.now() + 900_000, interval: 5 }
}

export const githubPollLoginMock = (): GithubLoginState => {
	if (Date.now() - loginStartedAt < LOGIN_DELAY_MS) return { state: "pending" }
	account = { login: "owner", name: "Owner", avatarUrl: AVATAR };
	return { state: "done", account }
}

export const githubDisconnectMock = (): void => {
	account = null;
}

export const githubRepositoriesMock = (): GithubRepository[] => {
	if (!account) throw { status: 409, code: "github-not-connected", details: {} };
	return repositories;
}

export const githubCreateRepositoryMock = (name: string, isPrivate: boolean): GithubRepository => {
	const created = { fullName: `owner/${name}`, isPrivate, defaultBranch: "main", updatedAt: Date.now(), description: null };
	repositories.unshift(created);
	return created;
}

export const isGithubConnectedMock = (): boolean => account !== null;

export const importMock = (source: string, id?: string): Project => {
	const name = source.trim().replace(/\.git$/, "").split("/").filter(Boolean).pop() ?? "";
	if (!/^[A-Za-z0-9._-]+$/.test(name)) throw { status: 400, code: "invalid-input", details: { fields: ["source"] } };
	if (name === "private-thing") throw { status: 409, code: "repository-private", details: {} };
	if (name === "not-shelly") throw { status: 400, code: "not-a-project", details: {} };
	const projectId = id ?? name.toLowerCase().replace(/[^a-z0-9-]/g, "-");
	if (projectId === "taken") throw { status: 409, code: "already-exists", details: { id: projectId } };
	return projectMock(projectId);
}