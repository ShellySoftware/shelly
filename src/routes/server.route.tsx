import clsx from "clsx";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import routesStyles from "./routes.module.scss";
import { serverApi } from "@/api/server.api";
import { useSavedServers } from "@/hooks/saved-servers.use";
import { FoundServer, SavedServer } from "@/interfaces/access.interface";
import { AuthLayout } from "@/layout/auth.layout";
import { ButtonWidget, InputFloatingWidget, NoticeWidget, RevealWidget, StyledTextWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { serverHost } from "@/utils/server-host.util";

export const ServerRoute: React.FC<{
	onConnected: (address: string) => void;
	onSwitch: (key: string) => void;
	onForgotCurrent: () => void;
	server?: string | null;
	onBack?: () => void;
}> = ({ onConnected, onSwitch, onForgotCurrent, server, onBack }) => {
	const { t } = useTranslation();
	const [saved, reloadSaved] = useSavedServers();
	const [removing, setRemoving] = useState<string | null>(null);
	const [address, setAddress] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [found, setFound] = useState<FoundServer[] | null>(null);
	const [isSearching, setIsSearching] = useState(false);
	const [joining, setJoining] = useState<string | null>(null);
	const addressRef = useRef<HTMLInputElement>(null);

	const search = async () => {
		setIsSearching(true);
		try {
			setFound(await serverApi.find());
		} finally {
			setIsSearching(false);
		}
	}

	useEffect(() => {
		addressRef.current?.focus();
		void search();
	}, []);

	const join = async (target: string) => {
		setIsLoading(true);
		setJoining(target);
		setError(null);
		try {
			onConnected(await serverApi.connect(target));
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsLoading(false);
			setJoining(null);
		}
	}

	const remove = async (item: SavedServer) => {
		setRemoving(item.key);
		try {
			await serverApi.remove(item.key);
			if (item.isCurrent) onForgotCurrent();
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setRemoving(null);
			reloadSaved();
		}
	}

	const savedIds = new Set(saved.map(item => item.id).filter(Boolean));
	const visible = found?.filter(item => !savedIds.has(item.id)) ?? null;

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!address.trim() || isLoading) return;
		await join(address.trim());
	}

	return (
		<AuthLayout
			screen="server"
			title={t("server.title")}
			subtitle={t("server.subtitle")}
		>
			<form
				className={routesStyles.form}
				onSubmit={submit}
			>
				{saved.length > 0 && (
					<div className={routesStyles.found}>
						<div className={routesStyles.found__head}>
							<StyledTextWidget
								size="s14"
								weight="w500"
							>
								{t("server.saved")}
							</StyledTextWidget>
						</div>
						<div className={routesStyles.found__list}>
							{saved.map(item => (
								<div
									key={item.key}
									className={routesStyles.found__row}
								>
									<button
										type="button"
										className={routesStyles.found__item}
										disabled={isLoading || removing !== null}
										onClick={() => (item.isCurrent && onBack ? onBack() : onSwitch(item.key))}
									>
										<span className={routesStyles.found__body}>
											<StyledTextWidget
												size="s14"
												weight="w500"
											>
												{item.name ?? serverHost(item.address)}
											</StyledTextWidget>
											<StyledTextWidget
												size="s12"
												weight="w400"
												className={routesStyles.muted}
											>
												{serverHost(item.address)}
											</StyledTextWidget>
										</span>
										<StyledTextWidget
											size="s12"
											weight="w500"
											className={routesStyles.muted}
										>
											{t(item.isCurrent ? "server.now" : item.isSignedIn ? "server.signed-in" : "server.needs-sign-in")}
										</StyledTextWidget>
									</button>
									<ButtonWidget
										variant="secondary"
										size="small"
										borderRadius="12px"
										text={t("server.remove")}
										isLoading={removing === item.key}
										isDisabled={isLoading || (removing !== null && removing !== item.key)}
										onClick={() => void remove(item)}
									/>
								</div>
							))}
						</div>
					</div>
				)}
				<div className={routesStyles.found}>
					<div className={routesStyles.found__head}>
						<StyledTextWidget
							size="s14"
							weight="w500"
						>
							{t("server.found")}
						</StyledTextWidget>
						<ButtonWidget
							variant="secondary"
							size="small"
							borderRadius="12px"
							text={t("server.search")}
							isLoading={isSearching}
							onClick={() => void search()}
						/>
					</div>
					{visible && visible.length > 0 ? (
						<div className={routesStyles.found__list}>
							{visible.map(item => (
								<button
									key={item.id}
									type="button"
									className={routesStyles.found__item}
									disabled={isLoading}
									onClick={() => void join(item.address)}
								>
									<span className={routesStyles.found__body}>
										<StyledTextWidget
											size="s14"
											weight="w500"
										>
											{item.name}
										</StyledTextWidget>
										<StyledTextWidget
											size="s12"
											weight="w400"
											className={routesStyles.muted}
										>
											{[serverHost(item.address), item.version ? `Shelly ${item.version}` : null].filter(Boolean).join(" · ")}
										</StyledTextWidget>
									</span>
									<StyledTextWidget
										size="s12"
										weight="w500"
										className={routesStyles.muted}
									>
										{joining === item.address ? t("server.joining") : t("server.submit")}
									</StyledTextWidget>
								</button>
							))}
						</div>
					) : (
						<StyledTextWidget
							size="s12"
							weight="w400"
							className={routesStyles.muted}
						>
							{t(isSearching || found === null ? "server.searching" : saved.length > 0 ? "server.none-new" : "server.none")}
						</StyledTextWidget>
					)}
				</div>
				<div className={routesStyles.field}>
					<InputFloatingWidget
						ref={addressRef}
						type="text"
						name="server"
						placeholder={t("server.address")}
						autoComplete="url"
						maxLength={253}
						value={address}
						onChange={event => {
							setError(null);
							setAddress(event.target.value);
						}}
					/>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={routesStyles.hint}
					>
						{t("server.hint")}
					</StyledTextWidget>
				</div>
				<RevealWidget isOpen={!!error}>
					<NoticeWidget>{error}</NoticeWidget>
				</RevealWidget>
				<div className={clsx(
					routesStyles.submit,
					{
						[routesStyles["submit--stack"]]: server && onBack
					}
				)}>
					<ButtonWidget
						variant="primary"
						borderRadius="12px"
						type="submit"
						text={t("server.submit")}
						isLoading={isLoading && joining === address.trim()}
						isDisabled={!address.trim() || isLoading}
					/>
					{server && onBack && (
						<ButtonWidget
							variant="secondary"
							borderRadius="12px"
							text={t("server.stay", { server: serverHost(server) })}
							onClick={onBack}
						/>
					)}
				</div>
			</form>
		</AuthLayout>
	);
}