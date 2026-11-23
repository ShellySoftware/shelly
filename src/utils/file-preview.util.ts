export type PreviewKind = "image" | "video" | "audio" | "pdf" | "text";

const EXTENSIONS: Record<PreviewKind, string[]> = {
	image: ["jpg", "jpeg", "png", "gif", "webp", "avif", "bmp"],
	video: ["mp4", "webm", "mov", "m4v"],
	audio: ["mp3", "m4a", "ogg", "opus", "wav", "flac", "aac"],
	pdf: ["pdf"],
	text: [
		"txt", "md", "markdown", "json", "csv", "tsv", "log", "xml", "yml", "yaml", "ini", "conf", "cfg", "toml", "env",
		"js", "mjs", "ts", "tsx", "jsx", "css", "scss", "html", "sh", "py", "rs", "go", "java", "c", "h", "cpp", "sql", "m3u", "srt", "vtt"
	]
};

export const TEXT_PREVIEW_BYTES = 256 * 1024;

export const previewKind = (name: string): PreviewKind | null => {
	const extension = name.includes(".") ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "";
	const found = (Object.keys(EXTENSIONS) as PreviewKind[]).find(kind => EXTENSIONS[kind].includes(extension));
	return found ?? null;
}