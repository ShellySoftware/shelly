import { GpuCheck, GpuHelperStatus, GpuState, LlmCheck, LlmModel, LlmState } from "@/interfaces/gpu.interface";

const MEBIBYTE = 1024 * 1024;
const CHECK_MS = 2500;
const shared: Record<string, boolean> = {}
const checks: Record<string, GpuCheck> = {}
const checking: Record<string, number> = {}
let helpersAllowed = true;
const DEVICES: Record<string, string> = { "intel-0": "Intel(R) Graphics (ADL GT2)", "nvidia-0": "NVIDIA GeForce RTX 3050 Laptop GPU" }

const wave = (period: number, low: number, high: number): number => Math.round(low + (high - low) * (0.5 + 0.5 * Math.sin(Date.now() / period)));

const settle = () => {
	for (const [id, startedAt] of Object.entries(checking)) {
		if (Date.now() - startedAt < CHECK_MS) continue;
		delete checking[id];
		checks[id] = { at: Date.now(), isWorking: true, device: DEVICES[id] ?? null, durationMs: CHECK_MS, message: null }
	}
}

export const gpuMock = (): GpuState => {
	settle();
	if ("__previewNoGpu" in window) return { cards: [], jobs: [], image: "missing", helpers: { isAllowed: helpersAllowed, active: [] } }
	return {
		cards: [
			{ id: "intel-0", vendor: "intel", name: "Intel Alder Lake-P", isIntegrated: true, memoryBytes: null, memoryUsedBytes: null, load: null, temperature: null, issue: null, isShared: shared["intel-0"] ?? true, check: checks["intel-0"] ?? null },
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
				isShared: shared["nvidia-0"] ?? true,
				check: checks["nvidia-0"] ?? null
			}
		],
		jobs: Object.entries(checking).map(([cardId, startedAt]) => ({ id: `check-${cardId}`, projectId: null, label: "check", cardId, state: "running", queuedAt: startedAt, startedAt })),
		image: "ready",
		helpers: {
			isAllowed: helpersAllowed,
			active: "__previewGpuHelper" in window ? [{ name: "DESKTOP-PC", projectId: "cinema", piece: 12, pieces: 30, progress: 0.4, startedAt: Date.now() - 20_000 }] : []
		}
	}
}

export const gpuShareMock = (id: string, isShared: boolean): GpuState => {
	shared[id] = isShared;
	return gpuMock();
}

export const gpuHelpersMock = (isAllowed: boolean): GpuState => {
	helpersAllowed = isAllowed;
	return gpuMock();
}

export const gpuCheckMock = (id: string): GpuState => {
	checking[id] ??= Date.now();
	return gpuMock();
}

export const gpuHelperMock = (): Promise<GpuHelperStatus> => {
	const phase = (window as { __previewGpuHelper?: GpuHelperStatus["state"] }).__previewGpuHelper ?? "idle";
	return Promise.resolve({
		state: phase,
		isSupported: true,
		isAuto: false,
		offer: phase === "offer" ? { workId: "work1", projectId: "cinema", piecesTotal: 120, piecesDone: 18, etaSeconds: 57600, label: "upscale video" } : null,
		card: "AMD Radeon RX 7700 XT",
		piece: phase === "working" ? 12 : null,
		pieces: phase === "working" ? 30 : null,
		progress: phase === "working" ? 0.4 : null,
		fps: phase === "working" ? 27.4 : null,
		install: phase === "installing" || phase === "downloading" ? 0.45 : null,
		done: 11,
		error: phase === "error" ? "network" : null
	});
}

const GIBIBYTE = 1024 ** 3;
const INSTALL_MS = 8000;
const llmModels: LlmModel[] = [
	{ name: "qwen3:8b", sizeBytes: 5_225_374_496, parameters: "8.2B", quantization: "Q4_K_M", family: "qwen3", tokensPerSecond: 41.3, isDefault: true },
	{ name: "qwen3:0.6b", sizeBytes: 522_653_767, parameters: "751.63M", quantization: "Q4_K_M", family: "qwen3", tokensPerSecond: 217.6, isDefault: false }
];
const llmInstalls = new Map<string, number>();

export const llmMock = (): LlmState => {
	for (const [name, startedAt] of llmInstalls) {
		if (Date.now() - startedAt < INSTALL_MS) continue;
		llmInstalls.delete(name);
		llmModels.push({ name, sizeBytes: 4 * GIBIBYTE, parameters: "7B", quantization: "Q4_K_M", family: null, tokensPerSecond: 38.2, isDefault: llmModels.length === 0 });
	}
	if ("__previewNoModels" in window && llmInstalls.size === 0) return { server: "off", error: null, models: [], installs: [], defaultModel: null }
	return {
		server: "ready",
		error: null,
		models: [...llmModels].sort((left, right) => left.name.localeCompare(right.name)),
		installs: [...llmInstalls].map(([name, startedAt]) => {
			const part = (Date.now() - startedAt) / INSTALL_MS;
			return part < 0.85 ? { name, state: "downloading" as const, progress: part / 0.85, error: null } : { name, state: "measuring" as const, progress: null, error: null }
		}),
		defaultModel: llmModels.find(model => model.isDefault)?.name ?? null
	}
}

export const llmCheckMock = (name: string): LlmCheck => {
	const weightsBytes = name.includes("70b") ? 42 * GIBIBYTE : name.includes("14b") ? 9.3 * GIBIBYTE : 5.2 * GIBIBYTE;
	const needBytes = Math.round(weightsBytes * 1.1 + GIBIBYTE);
	const videoBytes = 4 * GIBIBYTE;
	const memoryBytes = 16 * GIBIBYTE;
	const diskBytes = 30 * GIBIBYTE;
	const fits = needBytes <= videoBytes * 0.95 ? "gpu" : needBytes <= videoBytes + memoryBytes * 0.5 ? "ram" : "no";
	return { name, weightsBytes, needBytes, videoBytes, memoryBytes, diskBytes, verdict: fits !== "no" && weightsBytes + 10 * GIBIBYTE > diskBytes ? "disk" : fits }
}

export const llmInstallMock = (name: string): LlmState => {
	llmInstalls.set(name, Date.now());
	return llmMock();
}

export const llmRemoveMock = (name: string): LlmState => {
	const index = llmModels.findIndex(model => model.name === name);
	if (index >= 0) llmModels.splice(index, 1);
	if (!llmModels.some(model => model.isDefault) && llmModels[0]) llmModels[0].isDefault = true;
	return llmMock();
}

export const llmDefaultMock = (name: string): LlmState => {
	for (const model of llmModels) model.isDefault = model.name === name;
	return llmMock();
}