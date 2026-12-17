import { command, subscribe } from "@/api/tauri.api";
import { GpuHelperStatus } from "@/interfaces/gpu.interface";
import { gpuHelperMock } from "@/mock/gpu.mock";

export const gpuHelperApi = {
	status: (): Promise<GpuHelperStatus> => command<GpuHelperStatus>("gpu_helper_status", {}, gpuHelperMock),
	start: (): Promise<GpuHelperStatus> => command<GpuHelperStatus>("gpu_helper_start", {}, gpuHelperMock),
	stop: (): Promise<GpuHelperStatus> => command<GpuHelperStatus>("gpu_helper_stop", {}, gpuHelperMock),
	dismiss: (): Promise<GpuHelperStatus> => command<GpuHelperStatus>("gpu_helper_dismiss", {}, gpuHelperMock),
	setAuto: (isEnabled: boolean): Promise<GpuHelperStatus> => command<GpuHelperStatus>("gpu_helper_set_auto", { isEnabled }, gpuHelperMock),
	onChanged: (handler: (status: GpuHelperStatus) => void): (() => void) => subscribe<GpuHelperStatus>("gpu-helper", handler)
}