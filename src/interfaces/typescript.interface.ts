export type TypeRequest =
	| { kind: "sync"; files: Record<string, string> }
	| { kind: "diagnostics"; path: string; text: string }
	| { kind: "completions"; path: string; text: string; position: number }
	| { kind: "info"; path: string; text: string; position: number };

export interface TypeDiagnostic {
	from: number;
	to: number;
	message: string;
	severity: "error" | "warning" | "info";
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
	result: TypeDiagnostic[] | TypeCompletions | TypeInfo | null;
}