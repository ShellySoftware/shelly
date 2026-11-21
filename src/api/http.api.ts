import { command } from "@/api/tauri.api";

export class ApiError extends Error {
	constructor(readonly code: string, readonly status: number, readonly details: Record<string, unknown> = {}) {
		super(code);
	}
}

interface RawError {
	code?: unknown;
	status?: unknown;
	details?: unknown;
}

export const toApiError = (error: unknown): ApiError => {
	if (error instanceof ApiError) return error;
	const { code, status, details } = (typeof error === "object" && error !== null ? error : {}) as RawError;
	return new ApiError(
		typeof code === "string" ? code : "unknown",
		typeof status === "number" ? status : 0,
		typeof details === "object" && details !== null ? details as Record<string, unknown> : {}
	);
}

export const call = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
	try {
		return await command<T>(name, args);
	} catch (error) {
		throw toApiError(error);
	}
}

export const request = <T>(method: "GET" | "POST" | "DELETE", path: string, body?: unknown): Promise<T> => (
	call<T>("api_request", { method, path, body: body ?? null })
);