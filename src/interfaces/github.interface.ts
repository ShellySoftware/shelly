export interface GithubAccount {
	login: string;
	name: string | null;
	avatarUrl: string;
}

export interface GithubLogin {
	loginId: string;
	userCode: string;
	verificationUri: string;
	expiresAt: number;
	interval: number;
}

export type GithubLoginState = { state: "pending" } | { state: "done"; account: GithubAccount } | { state: "expired" } | { state: "denied" }

export interface GithubRepository {
	fullName: string;
	isPrivate: boolean;
	defaultBranch: string;
	updatedAt: number;
	description: string | null;
}