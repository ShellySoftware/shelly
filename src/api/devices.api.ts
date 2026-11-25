import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { Device, FoundDevice, Playback } from "@/interfaces/devices.interface";
import { deviceAddMock, deviceCheckMock, devicesMock, devicesScanMock } from "@/mock/devices.mock";

export const devicesApi = {
	list: (): Promise<Device[]> => previewOr(() => request<Device[]>("GET", "/devices"), () => devicesMock()),
	scan: (): Promise<FoundDevice[]> => previewOr(() => request<FoundDevice[]>("POST", "/devices/scan"), () => devicesScanMock(), 3500),
	add: (key: string, name: string): Promise<Device> => previewOr(() => request<Device>("POST", "/devices", { key, name }), () => deviceAddMock(key, name), 900),
	check: (name: string): Promise<Playback> => previewOr(() => request<Playback>("POST", `/devices/${encodeURIComponent(name)}/check`), () => deviceCheckMock(name), 900),
	remove: (name: string): Promise<void> => previewOr(() => request<void>("DELETE", `/devices/${encodeURIComponent(name)}`), () => undefined, 700)
}