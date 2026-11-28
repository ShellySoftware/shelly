import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { GithubAccount, GithubLogin, GithubLoginState, GithubRepository } from "@/interfaces/github.interface";
import { Project } from "@/interfaces/projects.interface";
import {
	githubAccountMock, githubCreateRepositoryMock, githubDisconnectMock, githubPollLoginMock, githubRepositoriesMock, githubStartLoginMock
} from "@/mock/github.mock";
import { importMock } from "@/mock/github.mock";

export const githubApi = {
	account: (): Promise<GithubAccount | null> => previewOr(() => request<GithubAccount | null>("GET", "/github"), () => githubAccountMock()),
	startLogin: (): Promise<GithubLogin> => previewOr(() => request<GithubLogin>("POST", "/github/login"), () => githubStartLoginMock(), 600),
	pollLogin: (loginId: string): Promise<GithubLoginState> => previewOr(() => request<GithubLoginState>("GET", `/github/login/${encodeURIComponent(loginId)}`), () => githubPollLoginMock(), 300),
	disconnect: (): Promise<void> => previewOr(() => request<void>("DELETE", "/github"), () => githubDisconnectMock()),
	repositories: (): Promise<GithubRepository[]> => previewOr(() => request<GithubRepository[]>("GET", "/github/repositories"), () => githubRepositoriesMock(), 700),
	createRepository: (name: string, isPrivate: boolean): Promise<GithubRepository> => previewOr(
		() => request<GithubRepository>("POST", "/github/repositories", { name, isPrivate }),
		() => githubCreateRepositoryMock(name, isPrivate),
		900
	),
	importRepository: (source: string, id?: string): Promise<Project> => previewOr(
		() => request<Project>("POST", "/project-imports", id ? { source, id } : { source }),
		() => importMock(source, id),
		2500
	)
}