import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { GitCommit, GitCommitFiles, GitDiff, GitOverview, GitStatus, GitSync } from "@/interfaces/git.interface";
import {
	gitBranchMock, gitCommitFilesMock, gitCommitMock, gitDiffMock, gitLogMock, gitOverviewMock, gitPullMock, gitPushMock, gitSetRepositoryMock, gitStatusMock
} from "@/mock/git.mock";
import { queryString } from "@/utils/query-string.util";

const at = (id: string): string => `/projects/${encodeURIComponent(id)}/git`;

export const gitApi = {
	status: (id: string): Promise<GitStatus> => previewOr(() => request<GitStatus>("GET", at(id)), () => gitStatusMock(id)),
	log: (id: string): Promise<GitCommit[]> => previewOr(() => request<GitCommit[]>("GET", `${at(id)}/log`), () => gitLogMock(id)),
	overview: (id: string): Promise<GitOverview> => previewOr(() => request<GitOverview>("GET", `${at(id)}/overview`), () => gitOverviewMock(id), 400),
	diff: (id: string, path: string, ref: string): Promise<GitDiff> => previewOr(
		() => request<GitDiff>("GET", `${at(id)}/diff${queryString({ path, ref })}`),
		() => gitDiffMock(id, path, ref),
		300
	),
	commitFiles: (id: string, hash: string): Promise<GitCommitFiles> => previewOr(() => request<GitCommitFiles>("GET", `${at(id)}/commits/${hash}`), () => gitCommitFilesMock(id, hash)),
	commit: (id: string, message: string): Promise<GitCommit> => previewOr(() => request<GitCommit>("POST", `${at(id)}/commit`, { message }), () => gitCommitMock(id, message), 700),
	createBranch: (id: string, name: string): Promise<GitOverview> => previewOr(() => request<GitOverview>("POST", `${at(id)}/branches`, { name }), () => gitBranchMock(id, "create", name), 500),
	switchBranch: (id: string, name: string): Promise<GitOverview> => previewOr(() => request<GitOverview>("POST", `${at(id)}/branches/switch`, { name }), () => gitBranchMock(id, "switch", name), 900),
	deleteBranch: (id: string, name: string): Promise<GitOverview> => previewOr(() => request<GitOverview>("POST", `${at(id)}/branches/delete`, { name }), () => gitBranchMock(id, "delete", name), 500),
	setRepository: (id: string, repository: string): Promise<GitStatus> => previewOr(() => request<GitStatus>("POST", `${at(id)}/remote`, { repository }), () => gitSetRepositoryMock(id, repository), 600),
	push: (id: string): Promise<GitStatus> => previewOr(() => request<GitStatus>("POST", `${at(id)}/push`), () => gitPushMock(id), 1500),
	pull: (id: string): Promise<GitSync> => previewOr(() => request<GitSync>("POST", `${at(id)}/pull`), () => gitPullMock(id), 1500)
}