import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { GitCommit, GitCommitFiles, GitStatus, GitSync } from "@/interfaces/git.interface";
import { gitCommitFilesMock, gitCommitMock, gitLogMock, gitPullMock, gitPushMock, gitSetRepositoryMock, gitStatusMock } from "@/mock/git.mock";

const at = (id: string): string => `/projects/${encodeURIComponent(id)}/git`;

export const gitApi = {
	status: (id: string): Promise<GitStatus> => previewOr(() => request<GitStatus>("GET", at(id)), () => gitStatusMock(id)),
	log: (id: string): Promise<GitCommit[]> => previewOr(() => request<GitCommit[]>("GET", `${at(id)}/log`), () => gitLogMock(id)),
	commitFiles: (id: string, hash: string): Promise<GitCommitFiles> => previewOr(() => request<GitCommitFiles>("GET", `${at(id)}/commits/${hash}`), () => gitCommitFilesMock(id, hash)),
	commit: (id: string, message: string): Promise<GitCommit> => previewOr(() => request<GitCommit>("POST", `${at(id)}/commit`, { message }), () => gitCommitMock(id, message), 700),
	setRepository: (id: string, repository: string): Promise<GitStatus> => previewOr(() => request<GitStatus>("POST", `${at(id)}/remote`, { repository }), () => gitSetRepositoryMock(id, repository), 600),
	push: (id: string): Promise<GitStatus> => previewOr(() => request<GitStatus>("POST", `${at(id)}/push`), () => gitPushMock(id), 1500),
	pull: (id: string): Promise<GitSync> => previewOr(() => request<GitSync>("POST", `${at(id)}/pull`), () => gitPullMock(id), 1500)
}