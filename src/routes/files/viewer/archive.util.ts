import { fetchRange } from "./viewer.shared";

export interface ArchiveItem {
	path: string;
	isFolder: boolean;
	sizeBytes: number;
	modifiedAt: number | null;
	isEncrypted: boolean;
}

export class ArchiveTooBigError extends Error {}

const ZIP_TAIL = 66 * 1024;
const DIRECTORY_LIMIT = 64 * 1024 * 1024;
const TAR_WINDOW = 256 * 1024;
const STREAM_CHUNK = 4 * 1024 * 1024;
export const STREAM_LIMIT = 2 * 1024 * 1024 * 1024;
const ITEM_LIMIT = 20000;

const u16 = (bytes: Uint8Array, at: number): number => bytes[at] | (bytes[at + 1] << 8);
const u32 = (bytes: Uint8Array, at: number): number => (bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16)) + bytes[at + 3] * 0x1000000;
const u64 = (bytes: Uint8Array, at: number): number => u32(bytes, at) + u32(bytes, at + 4) * 0x100000000;

const dosTime = (time: number, date: number): number | null => {
	if (!date) return null;
	return new Date(1980 + (date >> 9), ((date >> 5) & 15) - 1, date & 31, time >> 11, (time >> 5) & 63, (time & 31) * 2).getTime();
}

export const readZip = async (url: string, size: number): Promise<ArchiveItem[]> => {
	const tailStart = Math.max(0, size - ZIP_TAIL);
	const tail = await fetchRange(url, tailStart, size - 1);
	let end = -1;
	for (let index = tail.length - 22; index >= 0; index--) {
		if (u32(tail, index) === 0x06054b50) {
			end = index;
			break;
		}
	}
	if (end < 0) throw new Error("zip");
	let count = u16(tail, end + 10);
	let directorySize = u32(tail, end + 12);
	let directoryOffset = u32(tail, end + 16);
	if (directoryOffset === 0xffffffff && end >= 20 && u32(tail, end - 20) === 0x07064b50) {
		const recordAt = u64(tail, end - 12);
		const record = await fetchRange(url, recordAt, recordAt + 55);
		count = u64(record, 32);
		directorySize = u64(record, 40);
		directoryOffset = u64(record, 48);
	}
	if (directorySize > DIRECTORY_LIMIT) throw new ArchiveTooBigError();
	const directory = directoryOffset >= tailStart && directoryOffset + directorySize <= size ? tail.subarray(directoryOffset - tailStart, directoryOffset - tailStart + directorySize) : await fetchRange(url, directoryOffset, directoryOffset + directorySize - 1);
	const items: ArchiveItem[] = [];
	let at = 0;
	for (let index = 0; index < count && at + 46 <= directory.length && items.length < ITEM_LIMIT; index++) {
		if (u32(directory, at) !== 0x02014b50) break;
		const flags = u16(directory, at + 8);
		const nameLength = u16(directory, at + 28);
		const extraLength = u16(directory, at + 30);
		const commentLength = u16(directory, at + 32);
		const name = new TextDecoder("utf-8").decode(directory.subarray(at + 46, at + 46 + nameLength));
		let sizeBytes = u32(directory, at + 24);
		if (sizeBytes === 0xffffffff) {
			const extra = directory.subarray(at + 46 + nameLength, at + 46 + nameLength + extraLength);
			for (let cursor = 0; cursor + 4 <= extra.length;) {
				const id = u16(extra, cursor);
				const length = u16(extra, cursor + 2);
				if (id === 0x0001 && length >= 8) sizeBytes = u64(extra, cursor + 4);
				cursor += 4 + length;
			}
		}
		items.push({ path: name.replace(/\/$/, ""), isFolder: name.endsWith("/"), sizeBytes, modifiedAt: dosTime(u16(directory, at + 12), u16(directory, at + 14)), isEncrypted: (flags & 1) === 1 });
		at += 46 + nameLength + extraLength + commentLength;
	}
	return items;
}

const text = (bytes: Uint8Array, from: number, length: number): string => new TextDecoder("utf-8").decode(bytes.subarray(from, from + length)).replace(/\0.*$/s, "");
const octal = (bytes: Uint8Array, from: number, length: number): number => parseInt(text(bytes, from, length).trim() || "0", 8) || 0;

const paxPath = (bytes: Uint8Array): string | null => {
	const found = /(?:^|\n)\d+ path=([^\n]*)/.exec(new TextDecoder("utf-8").decode(bytes));
	return found ? found[1] : null;
}

type TarState = { longName: string | null; items: ArchiveItem[] }

const tarHeader = (header: Uint8Array, state: TarState, body: Uint8Array | null): "item" | "skip" | "end" => {
	if (header.every(byte => byte === 0)) return "end";
	const type = String.fromCharCode(header[156] || 48);
	const size = octal(header, 124, 12);
	if (type === "L" || type === "x") {
		if (body) state.longName = type === "L" ? text(body, 0, size) : paxPath(body.subarray(0, size)) ?? state.longName;
		return "skip";
	}
	if (type === "g") return "skip";
	const prefix = text(header, 257, 6).startsWith("ustar") ? text(header, 345, 155) : "";
	const name = state.longName ?? (prefix ? `${prefix}/${text(header, 0, 100)}` : text(header, 0, 100));
	state.longName = null;
	const isFolder = type === "5" || name.endsWith("/");
	const path = name.replace(/^\.\//, "").replace(/\/$/, "");
	if (path) state.items.push({ path, isFolder, sizeBytes: isFolder ? 0 : size, modifiedAt: octal(header, 136, 12) * 1000 || null, isEncrypted: false });
	return "item";
}

const blocks = (size: number): number => Math.ceil(size / 512) * 512;

export const readTar = async (url: string, size: number): Promise<ArchiveItem[]> => {
	const state: TarState = { longName: null, items: [] };
	let windowStart = 0;
	let window: Uint8Array = new Uint8Array(0);
	const slice = async (from: number, length: number): Promise<Uint8Array> => {
		if (from < windowStart || from + length > windowStart + window.length) {
			windowStart = from;
			window = await fetchRange(url, from, Math.min(size, from + Math.max(TAR_WINDOW, length)) - 1);
		}
		return window.subarray(from - windowStart, from - windowStart + length);
	}
	let at = 0;
	while (at + 512 <= size && state.items.length < ITEM_LIMIT) {
		const header = await slice(at, 512);
		if (header.length < 512) break;
		const type = String.fromCharCode(header[156] || 48);
		const bodySize = octal(header, 124, 12);
		const body = type === "L" || type === "x" ? await slice(at + 512, bodySize) : null;
		if (tarHeader(header, state, body) === "end") break;
		at += 512 + blocks(bodySize);
	}
	return state.items;
}

export const readTarGz = async (url: string, size: number, onProgress: (ratio: number) => void): Promise<ArchiveItem[]> => {
	if (size > STREAM_LIMIT) throw new ArchiveTooBigError();
	let offset = 0;
	const source = new ReadableStream<Uint8Array>({
		pull: async controller => {
			if (offset >= size) {
				controller.close();
				return;
			}
			const chunk = await fetchRange(url, offset, Math.min(size, offset + STREAM_CHUNK) - 1);
			offset += chunk.length;
			onProgress(offset / size);
			controller.enqueue(chunk);
		}
	});
	const reader = source.pipeThrough(new DecompressionStream("gzip") as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader();
	const state: TarState = { longName: null, items: [] };
	let buffer: Uint8Array = new Uint8Array(0);
	let skip = 0;
	let pending: { header: Uint8Array; size: number } | null = null;
	let isTar: boolean | null = null;
	while (state.items.length < ITEM_LIMIT) {
		const { value, done } = await reader.read();
		if (done) break;
		const joined = new Uint8Array(buffer.length + value.length);
		joined.set(buffer);
		joined.set(value, buffer.length);
		buffer = joined;
		let cursor = 0;
		let isFinished = false;
		while (true) {
			if (skip > 0) {
				const taken = Math.min(skip, buffer.length - cursor);
				skip -= taken;
				cursor += taken;
				if (skip > 0) break;
			}
			if (pending) {
				if (buffer.length - cursor < pending.size) break;
				tarHeader(pending.header, state, buffer.subarray(cursor, cursor + pending.size));
				skip = blocks(pending.size) - pending.size;
				cursor += pending.size;
				pending = null;
				continue;
			}
			if (buffer.length - cursor < 512) break;
			const header = buffer.subarray(cursor, cursor + 512);
			if (isTar === null) isTar = text(header, 257, 5) === "ustar" || octal(header, 148, 8) > 0;
			if (!isTar) {
				isFinished = true;
				break;
			}
			cursor += 512;
			const type = String.fromCharCode(header[156] || 48);
			const bodySize = octal(header, 124, 12);
			if (type === "L" || type === "x") {
				pending = { header: header.slice(), size: bodySize };
				continue;
			}
			if (tarHeader(header, state, null) === "end") {
				isFinished = true;
				break;
			}
			skip = blocks(bodySize);
		}
		buffer = buffer.slice(cursor);
		if (isFinished) break;
	}
	void reader.cancel().catch(() => undefined);
	return state.items;
}