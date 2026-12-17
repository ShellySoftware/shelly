import { GpuState } from "@/interfaces/gpu.interface";

const MEBIBYTE = 1024 * 1024;
const shared: Record<string, boolean> = {}

const wave = (period: number, low: number, high: number): number => Math.round(low + (high - low) * (0.5 + 0.5 * Math.sin(Date.now() / period)));

export const gpuMock = (): GpuState => {
	if ("__previewNoGpu" in window) return { cards: [] }
	return {
		cards: [
			{ id: "intel-0", vendor: "intel", name: "Intel Alder Lake-P", isIntegrated: true, memoryBytes: null, memoryUsedBytes: null, load: null, temperature: null, issue: null, isShared: shared["intel-0"] ?? true },
			{
				id: "nvidia-0",
				vendor: "nvidia",
				name: "NVIDIA GeForce RTX 3050 Laptop GPU",
				isIntegrated: false,
				memoryBytes: 4096 * MEBIBYTE,
				memoryUsedBytes: wave(4000, 300, 1900) * MEBIBYTE,
				load: wave(3000, 4, 87),
				temperature: wave(5000, 44, 71),
				issue: "__previewGpuToolkit" in window ? "no-toolkit" : null,
				isShared: shared["nvidia-0"] ?? true
			}
		]
	}
}

export const gpuShareMock = (id: string, isShared: boolean): GpuState => {
	shared[id] = isShared;
	return gpuMock();
}