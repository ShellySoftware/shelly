import clsx from "clsx";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import routesStyles from "./routes.module.scss";
import { serverApi } from "@/api/server.api";
import { useTimedError } from "@/hooks/timed-error.use";
import { AuthLayout } from "@/layout/auth.layout";
import { ButtonWidget, InputFloatingWidget, NoticeWidget, RevealWidget, StyledTextWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { serverHost } from "@/utils/server-host.util";

export const ServerRoute: React.FC<{ onConnected: (address: string) => void; server?: string | null; onBack?: () => void }> = ({ onConnected, server, onBack }) => {
	const { t } = useTranslation();
	const [address, setAddress] = useState("");
	const [error, setError] = useTimedError();
	const [isLoading, setIsLoading] = useState(false);
	const addressRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		addressRef.current?.focus();
	}, []);

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!address.trim() || isLoading) return;
		setIsLoading(true);
		setError(null);
		try {
			onConnected(await serverApi.connect(address.trim()));
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsLoading(false);
		}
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
						isLoading={isLoading}
						isDisabled={!address.trim()}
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