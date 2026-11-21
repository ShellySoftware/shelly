import { mocked } from "@/api/mock.api";
import { NotificationKey, Settings } from "@/interfaces/settings.interface";
import { passwordChangeMock, recoveryCodesMock, settingsMock, tunnelConnectMock } from "@/mock/settings.mock";

export const settingsApi = {
	get: (): Promise<Settings> => mocked(() => settingsMock()),
	changePassword: (current: string, _next: string, _code: string): Promise<void> => mocked(() => passwordChangeMock(current), 900),
	recoveryCodes: (): Promise<string[]> => mocked(() => recoveryCodesMock(), 900),
	endSession: (_id: string): Promise<void> => mocked(() => undefined, 600),
	endOtherSessions: (): Promise<void> => mocked(() => undefined, 800),
	renameServer: (name: string): Promise<string> => mocked(() => name, 600),
	checkUpdate: (): Promise<string> => mocked(() => "0.1.0", 1200),
	restartServer: (): Promise<number> => mocked(() => Date.now(), 2000),
	connectTunnel: (token: string): Promise<{ account: string }> => mocked(() => tunnelConnectMock(token), 1200),
	disconnectTunnel: (): Promise<void> => mocked(() => undefined, 700),
	setNotification: (_key: NotificationKey, isEnabled: boolean): Promise<boolean> => mocked(() => isEnabled, 400)
}