import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { GpuState } from "@/interfaces/gpu.interface";
import { gpuCheckMock, gpuHelpersMock, gpuMock, gpuShareMock } from "@/mock/gpu.mock";

export const gpuApi = {
	get: (): Promise<GpuState> => previewOr(() => request<GpuState>("GET", "/gpu"), () => gpuMock(), 300),
	share: (id: string, isShared: boolean): Promise<GpuState> => previewOr(() => request<GpuState>("POST", `/gpu/cards/${encodeURIComponent(id)}`, { isShared }), () => gpuShareMock(id, isShared)),
	check: (id: string): Promise<GpuState> => previewOr(() => request<GpuState>("POST", `/gpu/cards/${encodeURIComponent(id)}/check`), () => gpuCheckMock(id)),
	helpers: (isAllowed: boolean): Promise<GpuState> => previewOr(() => request<GpuState>("POST", "/gpu/helpers", { isAllowed }), () => gpuHelpersMock(isAllowed))
}