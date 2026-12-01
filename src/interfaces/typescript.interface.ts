export type TypeRequest =
	| { kind: "sync"; files: Record<string, string> }
	| { kind: "diagnostics"; path: string; text: string }
	| { kind: "completions"; path: string; text: string; position: number }
	| { kind: "info"; path: string; text: string; position: number }
	| { kind: "problems" };

export interface TypeDiagnostic {
	from: number;
	to: number;
	message: string;
	code: number;
	severity: "error" | "warning" | "info";
}

export interface TypeProblem {
	path: string;
	line: number;
	column: number;
	message: string;
	code: number;
	severity: TypeDiagnostic["severity"];
}

export interface TypeCompletions {
	isMember: boolean;
	options: { label: string; kind: string; sortText: string }[];
}

export interface TypeInfo {
	from: number;
	to: number;
	text: string;
	documentation: string;
}

export interface TypeResponse {
	id: number;
	result: TypeDiagnostic[] | TypeProblem[] | TypeCompletions | TypeInfo | null;
}