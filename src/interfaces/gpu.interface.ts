export type GpuVendor = "nvidia" | "intel" | "amd" | "other";

export type GpuIssue = "no-driver" | "no-toolkit";

export type GpuImageState = "missing" | "building" | "ready" | "failed";

export interface GpuCheck {
	at: number;
	isWorking: boolean;
	device: string | null;
	durationMs: number;
	message: string | null;
}

export interface GpuCard {
	id: string;
	vendor: GpuVendor;
	name: string;
	isIntegrated: boolean;
	memoryBytes: number | null;
	memoryUsedBytes: number | null;
	load: number | null;
	temperature: number | null;
	issue: GpuIssue | null;
	isShared: boolean;
	check: GpuCheck | null;
}

export interface GpuJob {
	id: string;
	projectId: string | null;
	label: string;
	cardId: string | null;
	state: "waiting" | "running";
	queuedAt: number;
	startedAt: number | null;
}

export interface GpuHelperActive {
	name: string;
	projectId: string;
	piece: number;
	pieces: number;
	progress: number | null;
	startedAt: number;
}

export interface GpuState {
	cards: GpuCard[];
	jobs: GpuJob[];
	image: GpuImageState;
	helpers?: { isAllowed: boolean; active: GpuHelperActive[] };
}

export interface GpuHelperOffer {
	workId: string;
	projectId: string;
	piecesTotal: number;
	piecesDone: number;
	etaSeconds: number | null;
	label: string;
}

export type GpuHelperPhase = "idle" | "offer" | "preparing" | "installing" | "downloading" | "working" | "paused" | "error";

export interface GpuHelperStatus {
	state: GpuHelperPhase;
	isSupported: boolean;
	isAuto: boolean;
	offer: GpuHelperOffer | null;
	card: string | null;
	piece: number | null;
	pieces: number | null;
	progress: number | null;
	fps: number | null;
	install: number | null;
	done: number;
	error: string | null;
}

export type LlmServerState = "off" | "starting" | "ready" | "failed";

export type LlmVerdict = "gpu" | "ram" | "no" | "disk";

export interface LlmModel {
	name: string;
	sizeBytes: number;
	parameters: string | null;
	quantization: string | null;
	family: string | null;
	tokensPerSecond: number | null;
	isDefault: boolean;
}

export interface LlmInstall {
	name: string;
	state: "starting" | "downloading" | "measuring" | "failed";
	progress: number | null;
	error: string | null;
}

export interface LlmState {
	server: LlmServerState;
	error: string | null;
	models: LlmModel[];
	installs: LlmInstall[];
	defaultModel: string | null;
}

export interface LlmCheck {
	name: string;
	weightsBytes: number;
	needBytes: number;
	videoBytes: number;
	memoryBytes: number;
	diskBytes: number;
	verdict: LlmVerdict;
}