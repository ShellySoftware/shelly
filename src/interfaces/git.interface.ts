export type GitChangeKind = "added" | "modified" | "deleted" | "renamed";

export interface GitChange {
	path: string;
	kind: GitChangeKind;
}

export interface GitStatus {
	branch: string;
	changes: GitChange[];
	repository: string | null;
	ahead: number;
	behind: number;
	isConnected: boolean;
}

export interface GitSync {
	status: GitStatus;
	isUpdated: boolean;
}

export interface GitCommit {
	hash: string;
	parents: string[];
	author: string;
	time: number;
	refs: string[];
	subject: string;
}

export interface GitCommitFiles {
	hash: string;
	changes: GitChange[];
}

export interface GitBranch {
	name: string;
	isCurrent: boolean;
}

export interface GitOverview {
	status: GitStatus;
	commits: GitCommit[];
	branches: GitBranch[];
}

export interface GitDiff {
	path: string;
	ref: string;
	before: string | null;
	after: string | null;
	isBinary: boolean;
}