import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import editorStyles from "./editor.module.scss";
import { gitApi } from "@/api/git.api";
import { githubApi } from "@/api/github.api";
import { GitStatus } from "@/interfaces/git.interface";
import { GithubRepository } from "@/interfaces/github.interface";
import { ButtonWidget, CrossfadeWidget, LoaderSpinnerWidget, NoticeWidget, RevealWidget, StyledTextWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";

export const EditorRemote: React.FC<{ project: string; status: GitStatus; onStatus: (status: GitStatus) => void; onPulled: () => void }> = ({ project, status, onStatus, onPulled }) => {
	const { t } = useTranslation();
	const [repositories, setRepositories] = useState<GithubRepository[] | null>(null);
	const [isChoosing, setIsChoosing] = useState(false);
	const [busy, setBusy] = useState<"push" | "pull" | "link" | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);

	useEffect(() => {
		if (!isChoosing || repositories) return;
		void githubApi.repositories().then(setRepositories).catch(caught => setError(errorMessage(caught)));
	}, [isChoosing, repositories]);

	const act = async (kind: "push" | "pull" | "link", run: () => Promise<void>) => {
		setBusy(kind);
		setError(null);
		setNotice(null);
		try {
			await run();
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setBusy(null);
		}
	}

	const link = (repository: string) => act("link", async () => {
		onStatus(await gitApi.setRepository(project, repository));
		setIsChoosing(false);
	});

	if (!status.isConnected) {
		return (
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={editorStyles.doc__text}
			>
				{t("editor.git.connect-github")}
			</StyledTextWidget>
		);
	}

	return (
		<div className={editorStyles.remote}>
			<CrossfadeWidget swapKey={status.repository ?? (isChoosing ? "choose" : "none")}>
				{status.repository ? (
					<div className={editorStyles.remote__row}>
						<StyledTextWidget
							size="s12"
							weight="w500"
							className={editorStyles.remote__name}
						>
							{status.repository}
						</StyledTextWidget>
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={status.behind > 0 ? t("editor.git.pull-count", { count: status.behind }) : t("editor.git.pull")}
							isLoading={busy === "pull"}
							isDisabled={busy !== null}
							onClick={() => void act("pull", async () => {
								const synced = await gitApi.pull(project);
								onStatus(synced.status);
								setNotice(t(synced.isUpdated ? "editor.git.pulled" : "editor.git.up-to-date"));
								if (synced.isUpdated) onPulled();
							})}
						/>
						<ButtonWidget
							variant="primary"
							size="small"
							borderRadius="12px"
							text={status.ahead > 0 ? t("editor.git.push-count", { count: status.ahead }) : t("editor.git.push")}
							isLoading={busy === "push"}
							isDisabled={busy !== null}
							onClick={() => void act("push", async () => {
								onStatus(await gitApi.push(project));
								setNotice(t("editor.git.pushed"));
							})}
						/>
					</div>
				) : isChoosing ? (
					<div className={editorStyles.remote__choose}>
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t("editor.git.create-repository", { name: project })}
							isLoading={busy === "link"}
							isDisabled={busy !== null}
							onClick={() => void act("link", async () => {
								const created = await githubApi.createRepository(project, true);
								onStatus(await gitApi.setRepository(project, created.fullName));
								setIsChoosing(false);
							})}
						/>
						{repositories ? (
							<ul className={editorStyles.remote__list}>
								{repositories.map(repository => (
									<li key={repository.fullName}>
										<button
											type="button"
											className={editorStyles.remote__option}
											disabled={busy !== null}
											onClick={() => void link(repository.fullName)}
										>
											<span className={editorStyles.remote__name}>{repository.fullName}</span>
											<span className={editorStyles.remote__private}>{t(repository.isPrivate ? "editor.git.private" : "editor.git.public")}</span>
										</button>
									</li>
								))}
							</ul>
						) : !error && (
							<LoaderSpinnerWidget
								size={16}
								borderWidth={2}
							/>
						)}
					</div>
				) : (
					<ButtonWidget
						variant="secondary"
						size="small"
						borderRadius="12px"
						text={t("editor.git.link")}
						onClick={() => setIsChoosing(true)}
					/>
				)}
			</CrossfadeWidget>
			<RevealWidget isOpen={!!error}>
				<NoticeWidget>{error}</NoticeWidget>
			</RevealWidget>
			<RevealWidget isOpen={!!notice && !error}>
				<StyledTextWidget
					size="s12"
					weight="w400"
					className={editorStyles.doc__text}
				>
					{notice}
				</StyledTextWidget>
			</RevealWidget>
		</div>
	);
}

EditorRemote.displayName = "Editor.Remote";