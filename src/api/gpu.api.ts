import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { GpuState, LlmCheck, LlmState } from "@/interfaces/gpu.interface";
import { gpuCheckMock, gpuHelpersMock, gpuMock, gpuShareMock, llmCheckMock, llmDefaultMock, llmInstallMock, llmMock, llmRemoveMock } from "@/mock/gpu.mock";

export const gpuApi = {
	get: (): Promise<GpuState> => previewOr(() => request<GpuState>("GET", "/gpu"), () => gpuMock(), 300),
	share: (id: string, isShared: boolean): Promise<GpuState> => previewOr(() => request<GpuState>("POST", `/gpu/cards/${encodeURIComponent(id)}`, { isShared }), () => gpuShareMock(id, isShared)),
	check: (id: string): Promise<GpuState> => previewOr(() => request<GpuState>("POST", `/gpu/cards/${encodeURIComponent(id)}/check`), () => gpuCheckMock(id)),
	helpers: (isAllowed: boolean): Promise<GpuState> => previewOr(() => request<GpuState>("POST", "/gpu/helpers", { isAllowed }), () => gpuHelpersMock(isAllowed)),
	llm: (): Promise<LlmState> => previewOr(() => request<LlmState>("GET", "/gpu/llm"), () => llmMock(), 300),
	checkModel: (name: string): Promise<LlmCheck> => previewOr(() => request<LlmCheck>("POST", "/gpu/llm/check", { name }), () => llmCheckMock(name), 600),
	installModel: (name: string): Promise<LlmState> => previewOr(() => request<LlmState>("POST", "/gpu/llm/install", { name }), () => llmInstallMock(name)),
	removeModel: (name: string): Promise<LlmState> => previewOr(() => request<LlmState>("POST", "/gpu/llm/remove", { name }), () => llmRemoveMock(name)),
	defaultModel: (name: string): Promise<LlmState> => previewOr(() => request<LlmState>("POST", "/gpu/llm/default", { name }), () => llmDefaultMock(name))
}