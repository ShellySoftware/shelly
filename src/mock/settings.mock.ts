import { Settings } from "@/interfaces/settings.interface";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const settingsMock = (now = Date.now()): Settings => ({
	server: { name: "Home server", address: "192.168.1.10:3100", version: "0.1.0", startedAt: now - 4 * DAY },
	security: { passwordChangedAt: now - 38 * DAY, recoveryCodesLeft: 9 },
	sessions: [
		{ id: "current", device: "Shelly · Linux", address: "192.168.1.10", createdAt: now - 4 * DAY, lastSeenAt: now, isCurrent: true },
		{ id: "laptop", device: "Shelly · Linux", address: "192.168.1.24", createdAt: now - 20 * 60 * 1000, lastSeenAt: now - 12 * 60 * 1000, isCurrent: false },
		{ id: "browser", device: "Firefox · Windows", address: "192.168.1.31", createdAt: now - 6 * DAY, lastSeenAt: now - 4 * HOUR, isCurrent: false }
	],
	notifications: { disk: true, "sign-in": true, "task-failed": true, "project-stopped": true, update: false },
	tunnel: { account: "owner@example.com" }
})

export const passwordChangeMock = (current: string): void => {
	if (current === "wrong") throw { status: 401, code: "invalid-credentials", details: {} };
}

export const recoveryCodesMock = (): string[] => ["m4qk-7xpd", "t9rw-2fgh", "c3zb-p8jn", "x2ve-5kqm", "hy7r-uq4a", "n8vd-6wsb", "b5kz-3mpe", "q9ft-4rxh", "z6gy-2nwc", "e7dm-9kpt"];

export const tunnelConnectMock = (token: string): { account: string } => {
	if (token.trim().length < 20) throw { status: 400, code: "tunnel-rejected", details: {} };
	return { account: "owner@example.com" }
}