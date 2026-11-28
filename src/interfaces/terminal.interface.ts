export interface TerminalLine {
	text: string;
	tone: "plain" | "success" | "error" | "command" | "muted";
}

export interface TerminalResult {
	exitCode: number;
	isTimedOut: boolean;
	isStopped: boolean;
	isTruncated: boolean;
	filesChanged: boolean;
	lines?: TerminalLine[];
}

export interface TerminalOutput {
	project: string;
	runId: string;
	lines: { text: string; stream: "stdout" | "stderr" }[];
	partial?: string | null;
}