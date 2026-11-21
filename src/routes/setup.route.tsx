import clsx from "clsx";
import QRCode from "qrcode";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import routesStyles from "./routes.module.scss";
import { ownerApi } from "@/api/owner.api";
import { AuthLayout } from "@/layout/auth.layout";
import { ButtonWidget, InputFloatingWidget, NoticeWidget, RevealWidget, StyledTextWidget, VerificationCodeGroupWidget } from "@/widget";
import { errorMessage } from "@/utils/api-error.util";
import { session } from "@/utils/session.util";

type Step = "password" | "code" | "codes";

const STEPS: Step[] = ["password", "code", "codes"];

const Steps: React.FC<{ step: Step }> = ({ step }) => (
	<div
		aria-hidden
		className={routesStyles.steps}
	>
		{STEPS.map((item, index) => (
			<span
				key={item}
				className={clsx(routesStyles.steps__step, { [routesStyles["steps__step--done"]]: index <= STEPS.indexOf(step) })}
			/>
		))}
	</div>
);

export const SetupRoute: React.FC = () => {
	const { t } = useTranslation();
	const [step, setStep] = useState<Step>("password");
	const [setupKey, setSetupKey] = useState("");
	const [password, setPassword] = useState("");
	const [repeat, setRepeat] = useState("");
	const [setup, setSetup] = useState<{ setupToken: string; otpauthUrl: string } | null>(null);
	const [qr, setQr] = useState<string | null>(null);
	const [code, setCode] = useState("");
	const [result, setResult] = useState<{ recoveryCodes: string[] } | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [isCopied, setIsCopied] = useState(false);
	const keyRef = useRef<HTMLInputElement>(null);
	const secret = setup ? new URL(setup.otpauthUrl).searchParams.get("secret") ?? "" : "";

	useEffect(() => {
		if (step === "password") keyRef.current?.focus();
	}, [step]);

	useEffect(() => {
		if (!setup) return;
		void QRCode.toDataURL(setup.otpauthUrl, { margin: 1, width: 272, color: { dark: "#111111", light: "#FFFFFF" } }).then(setQr);
	}, [setup]);

	const run = async (work: () => Promise<void>) => {
		setIsLoading(true);
		setError(null);
		try {
			await work();
		} catch (caught) {
			setError(errorMessage(caught));
		} finally {
			setIsLoading(false);
		}
	}

	const start = (event: React.FormEvent) => {
		event.preventDefault();
		if (password !== repeat) {
			setError(t("setup.password.mismatch"));
			return;
		}
		void run(async () => {
			setSetup(await ownerApi.startSetup(setupKey.trim().toUpperCase(), password));
			setStep("code");
		});
	}

	const finish = (event: React.FormEvent) => {
		event.preventDefault();
		if (!setup) return;
		void run(async () => {
			setResult(await ownerApi.finishSetup(setup.setupToken, code));
			setStep("codes");
		}).finally(() => setCode(""));
	}

	const copyCodes = () => {
		if (!result) return;
		void navigator.clipboard.writeText(result.recoveryCodes.join("\n")).then(() => setIsCopied(true));
	}

	if (step === "codes" && result) {
		return (
			<AuthLayout
				title={t("setup.codes.title")}
				subtitle={t("setup.codes.subtitle")}
			>
				<Steps step={step} />
				<ul className={routesStyles.codes}>
					{result.recoveryCodes.map(item => <li key={item}>{item}</li>)}
				</ul>
				<div className={routesStyles.actions}>
					<ButtonWidget
						variant="secondary"
						borderRadius="12px"
						text={t(isCopied ? "setup.codes.copied" : "setup.codes.copy")}
						onClick={copyCodes}
					/>
					<ButtonWidget
						variant="primary"
						borderRadius="12px"
						text={t("setup.codes.done")}
						onClick={() => session.set(true)}
					/>
				</div>
			</AuthLayout>
		);
	}

	if (step === "code" && setup) {
		return (
			<AuthLayout
				title={t("setup.code.title")}
				subtitle={t("setup.code.subtitle")}
			>
				<Steps step={step} />
				<form
					className={routesStyles.form}
					onSubmit={finish}
				>
					<div className={routesStyles.qr}>
						{qr && (
							<img
								src={qr}
								alt={t("setup.code.qr")}
								className={routesStyles.qr__image}
							/>
						)}
						<span className={routesStyles.qr__text}>
							{t("setup.code.manual")}
							<span className={routesStyles.secret}>{secret}</span>
						</span>
					</div>
					<VerificationCodeGroupWidget
						name="code"
						value={code}
						cellLabel={(position, length) => t("setup.code.cell", { position, length })}
						onChange={event => {
							setError(null);
							setCode(event.target.value.replace(/\D/g, ""));
						}}
					/>
					<RevealWidget isOpen={!!error}>
						<NoticeWidget>{error}</NoticeWidget>
					</RevealWidget>
					<div className={routesStyles.submit}>
						<ButtonWidget
							variant="primary"
							borderRadius="12px"
							type="submit"
							text={t("setup.code.submit")}
							isLoading={isLoading}
							isDisabled={code.length !== 6}
						/>
					</div>
				</form>
			</AuthLayout>
		);
	}

	return (
		<AuthLayout
			title={t("setup.password.title")}
			subtitle={t("setup.password.subtitle")}
		>
			<Steps step={step} />
			<form
				className={routesStyles.form}
				onSubmit={start}
			>
				<InputFloatingWidget
					ref={keyRef}
					type="text"
					name="setup-key"
					placeholder={t("setup.password.key")}
					maxLength={14}
					value={setupKey}
					onChange={event => {
						setError(null);
						setSetupKey(event.target.value);
					}}
				/>
				<div className={routesStyles.field}>
					<InputFloatingWidget
						type="password"
						name="new-password"
						placeholder={t("setup.password.password")}
						autoComplete="new-password"
						value={password}
						onChange={event => {
							setError(null);
							setPassword(event.target.value);
						}}
					/>
					<StyledTextWidget
						size="s12"
						weight="w400"
						className={routesStyles.hint}
					>
						{t("setup.password.password-hint")}
					</StyledTextWidget>
				</div>
				<InputFloatingWidget
					type="password"
					name="repeat-password"
					placeholder={t("setup.password.repeat")}
					autoComplete="new-password"
					value={repeat}
					onChange={event => {
						setError(null);
						setRepeat(event.target.value);
					}}
				/>
				<RevealWidget isOpen={!!error}>
					<NoticeWidget>{error}</NoticeWidget>
				</RevealWidget>
				<div className={routesStyles.submit}>
					<ButtonWidget
						variant="primary"
						borderRadius="12px"
						type="submit"
						text={t("setup.password.submit")}
						isLoading={isLoading}
						isDisabled={setupKey.trim().length !== 14 || password.length < 12 || !repeat}
					/>
				</div>
			</form>
		</AuthLayout>
	);
}