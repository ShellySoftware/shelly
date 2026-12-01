import { invoke, InvokeArgs, isTauri } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";

export const isAvailable = (): boolean => isTauri();
export const command = <T>(name: string, args: InvokeArgs = {}, mock?: () => Promise<T>): Promise<T> => {
	if (isTauri()) return invoke<T>(name, args);
	return mock ? mock() : Promise.reject(new Error(`${name} is only available in Tauri`));
}

export const commandBytes = <T>(name: string, bytes: Uint8Array, headers: Record<string, string>): Promise<T> => invoke<T>(name, bytes, { headers });
export const stopListening = (unlisten: Promise<UnlistenFn>): (() => void) => () => void unlisten.then(stop => stop());

export const subscribe = <T>(event: string, handler: (payload: T) => void): (() => void) => (
	isTauri() ? stopListening(listen<T>(event, message => handler(message.payload))) : () => undefined
);