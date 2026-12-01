import { createReadStream, existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, Plugin } from "vite";

const sdkDir = path.resolve(process.cwd(), process.env.SHELLY_SDK_DIR ?? "../backend/packages/sdk");
const samplesDir = path.resolve(process.cwd(), ".tmp/preview-samples");
const SAMPLE_TYPES: Record<string, string> = {
	".jpg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp4": "video/mp4", ".webm": "video/webm",
	".mp3": "audio/mpeg", ".flac": "audio/flac", ".pdf": "application/pdf", ".json": "application/json", ".txt": "text/plain; charset=utf-8"
}

if (!existsSync(path.join(sdkDir, "index.d.ts"))) {
	throw new Error(`The @shelly/sdk types are not found in ${sdkDir}. Put the backend repository next to this folder as ../backend or set SHELLY_SDK_DIR to its packages/sdk folder.`);
}

const previewSamples = (): Plugin => ({
	name: "shelly-preview-samples",
	apply: "serve",
	configureServer: server => {
		server.middlewares.use("/__preview-samples/", (request, response) => {
			const name = decodeURIComponent((request.url ?? "").split("?")[0].replace(/^\//, ""));
			if (name === "list.json") {
				const list = existsSync(samplesDir) ? readdirSync(samplesDir).filter(item => statSync(path.join(samplesDir, item)).isFile()).map(item => ({ name: item, sizeBytes: statSync(path.join(samplesDir, item)).size })) : [];
				response.setHeader("content-type", "application/json");
				response.end(JSON.stringify(list));
				return;
			}
			const file = path.join(samplesDir, path.basename(name));
			if (!name || !existsSync(file)) {
				response.statusCode = 404;
				response.end();
				return;
			}
			const size = statSync(file).size;
			const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? "");
			const start = range?.[1] ? Number(range[1]) : 0;
			const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
			if (start > end) {
				response.statusCode = 416;
				response.setHeader("content-range", `bytes */${size}`);
				response.end();
				return;
			}
			response.setHeader("content-type", SAMPLE_TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream");
			response.setHeader("accept-ranges", "bytes");
			response.setHeader("content-length", String(end - start + 1));
			if (range) {
				response.statusCode = 206;
				response.setHeader("content-range", `bytes ${start}-${end}/${size}`);
			}
			createReadStream(file, { start, end }).pipe(response);
		});
	}
});

export default defineConfig({
	resolve: {
		alias: {
			"@": path.resolve(process.cwd(), "src"),
			"@shelly-sdk": sdkDir
		}
	},
	server: {
		port: 5180,
		strictPort: true,
		fs: {
			allow: [process.cwd(), sdkDir]
		}
	},
	css: {
		preprocessorOptions: {
			scss: {
				api: "modern-compiler"
			}
		}
	},
	plugins: [react(), previewSamples()]
});