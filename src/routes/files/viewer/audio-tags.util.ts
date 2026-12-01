export interface AudioTags {
	title: string | null;
	artist: string | null;
	album: string | null;
	year: string | null;
	track: string | null;
	quality: { bits: number; rate: number } | null;
	cover: Blob | null;
}

const EMPTY: AudioTags = { title: null, artist: null, album: null, year: null, track: null, quality: null, cover: null };
export const TAG_LIMIT = 16 * 1024 * 1024;

const syncsafe = (bytes: Uint8Array, at: number): number => ((bytes[at] & 0x7f) << 21) | ((bytes[at + 1] & 0x7f) << 14) | ((bytes[at + 2] & 0x7f) << 7) | (bytes[at + 3] & 0x7f);

const bigEndian = (bytes: Uint8Array, at: number, length: number): number => {
	let value = 0;
	for (let index = 0; index < length; index++) value = value * 256 + bytes[at + index];
	return value;
}

const littleEndian = (bytes: Uint8Array, at: number): number => bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16) | (bytes[at + 3] << 24);

const decoderOf = (encoding: number): TextDecoder => new TextDecoder(encoding === 0 ? "latin1" : encoding === 1 ? "utf-16" : encoding === 2 ? "utf-16be" : "utf-8");

const textOf = (bytes: Uint8Array): string | null => {
	const value = decoderOf(bytes[0]).decode(bytes.subarray(1)).replace(/\0+$/, "").split("\0")[0].trim();
	return value || null;
}

const terminator = (bytes: Uint8Array, from: number, isWide: boolean): number => {
	for (let index = from; index < bytes.length - (isWide ? 1 : 0); index += isWide ? 2 : 1) {
		if (bytes[index] === 0 && (!isWide || bytes[index + 1] === 0)) return index;
	}
	return bytes.length;
}

export const id3Size = (bytes: Uint8Array): number => (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33 ? syncsafe(bytes, 6) + 10 : 0);

export const readId3 = (bytes: Uint8Array): AudioTags => {
	const size = id3Size(bytes);
	if (!size) return EMPTY;
	const version = bytes[3];
	const tags: AudioTags = { ...EMPTY };
	let at = 10;
	if (bytes[5] & 0x40) at += version === 4 ? syncsafe(bytes, 10) : bigEndian(bytes, 10, 4) + 4;
	const end = Math.min(size, bytes.length);
	while (at + 10 <= end) {
		const id = String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);
		if (!/^[A-Z0-9]{4}$/.test(id)) break;
		const length = version === 4 ? syncsafe(bytes, at + 4) : bigEndian(bytes, at + 4, 4);
		const body = bytes.subarray(at + 10, Math.min(at + 10 + length, end));
		if (id === "TIT2") tags.title = textOf(body);
		if (id === "TPE1") tags.artist = textOf(body);
		if (id === "TALB") tags.album = textOf(body);
		if (id === "TYER" || id === "TDRC") tags.year = textOf(body)?.slice(0, 4) ?? null;
		if (id === "TRCK") tags.track = textOf(body);
		if (id === "APIC" && !tags.cover) {
			const encoding = body[0];
			const mimeEnd = terminator(body, 1, false);
			const mime = new TextDecoder("latin1").decode(body.subarray(1, mimeEnd)) || "image/jpeg";
			const isWide = encoding === 1 || encoding === 2;
			const descriptionEnd = terminator(body, mimeEnd + 2, isWide);
			const data = body.subarray(descriptionEnd + (isWide ? 2 : 1));
			if (data.length > 0) tags.cover = new Blob([data.slice()], { type: mime.includes("/") ? mime : `image/${mime.toLowerCase()}` });
		}
		at += 10 + length;
	}
	return tags;
}

export const flacEnd = (bytes: Uint8Array): number | null => {
	if (String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== "fLaC") return null;
	let at = 4;
	while (at + 4 <= bytes.length) {
		const isLast = (bytes[at] & 0x80) !== 0;
		at += 4 + bigEndian(bytes, at + 1, 3);
		if (isLast) return at;
	}
	return at + 4;
}

export const readFlac = (bytes: Uint8Array): AudioTags => {
	const tags: AudioTags = { ...EMPTY };
	let at = 4;
	while (at + 4 <= bytes.length) {
		const header = bytes[at];
		const type = header & 0x7f;
		const length = bigEndian(bytes, at + 1, 3);
		const body = bytes.subarray(at + 4, at + 4 + length);
		if (type === 0 && body.length >= 18) {
			const rate = (body[10] << 12) | (body[11] << 4) | (body[12] >> 4);
			const bits = (((body[12] & 0x01) << 4) | (body[13] >> 4)) + 1;
			tags.quality = { bits, rate: Math.round(rate / 100) / 10 };
		}
		if (type === 4 && body.length >= 8) {
			let cursor = 4 + littleEndian(body, 0);
			const count = littleEndian(body, cursor);
			cursor += 4;
			for (let index = 0; index < count && cursor + 4 <= body.length; index++) {
				const size = littleEndian(body, cursor);
				const comment = new TextDecoder("utf-8").decode(body.subarray(cursor + 4, cursor + 4 + size));
				cursor += 4 + size;
				const split = comment.indexOf("=");
				const name = comment.slice(0, split).toUpperCase();
				const value = comment.slice(split + 1).trim() || null;
				if (name === "TITLE") tags.title = value;
				if (name === "ARTIST") tags.artist = value;
				if (name === "ALBUM") tags.album = value;
				if (name === "DATE") tags.year = value?.slice(0, 4) ?? null;
				if (name === "TRACKNUMBER") tags.track = value;
			}
		}
		if (type === 6 && !tags.cover && body.length > 32) {
			let cursor = 4;
			const mimeLength = bigEndian(body, cursor, 4);
			const mime = new TextDecoder("latin1").decode(body.subarray(cursor + 4, cursor + 4 + mimeLength));
			cursor += 4 + mimeLength;
			cursor += 4 + bigEndian(body, cursor, 4) + 16;
			const dataLength = bigEndian(body, cursor, 4);
			tags.cover = new Blob([body.slice(cursor + 4, cursor + 4 + dataLength)], { type: mime || "image/jpeg" });
		}
		at += 4 + length;
		if (header & 0x80) break;
	}
	return tags;
}