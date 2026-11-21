import { ProjectFile } from "@/interfaces/projects.interface";
import { TerminalLine } from "@/interfaces/terminal.interface";

const plain = (text: string): TerminalLine => ({ text, tone: "plain" });

export const terminalRunMock = (command: string, files: ProjectFile[]): TerminalLine[] => {
	const [name, ...parts] = command.trim().split(/\s+/);
	if (name === "help") return ["npm test — run the project's tests", "npm run build — check that the draft builds", "ls [folder] — list files", "cat <file> — print a file", "clear — clear the terminal"].map(plain);
	if (name === "ls") {
		const folder = parts[0] ? `${parts[0].replace(/\/+$/, "")}/` : "";
		const names = [...new Set(files.filter(file => file.path.startsWith(folder)).map(file => file.path.slice(folder.length).split("/")[0]))].sort();
		return names.length > 0 ? [plain(names.join("  "))] : [{ text: `ls: ${parts[0]}: No such file or directory`, tone: "error" }];
	}
	if (name === "cat") {
		const file = files.find(item => item.path === parts[0]);
		return file ? file.content.split("\n").map(plain) : [{ text: `cat: ${parts[0] ?? ""}: No such file or directory`, tone: "error" }];
	}
	if (name === "npm" && parts[0] === "test") {
		const tests = files.filter(file => /\.test\.[jt]s$/.test(file.path));
		if (tests.length === 0) return [plain("No test files found. Add a file like tests/main.test.ts.")];
		const failed = tests.filter(file => file.content.includes("FAIL"));
		return [
			...tests.map(file => ({ text: `${failed.includes(file) ? "✗" : "✓"} ${file.path}`, tone: failed.includes(file) ? "error" as const : "success" as const })),
			{ text: `${tests.length - failed.length} passed, ${failed.length} failed`, tone: failed.length > 0 ? "error" : "success" }
		];
	}
	if (name === "npm" && parts[0] === "run" && parts[1] === "build") {
		const broken = files.find(file => file.content.includes("FAIL"));
		return broken ? [{ text: `error in ${broken.path}: build failed`, tone: "error" }] : [{ text: `built ${files.length} files`, tone: "success" }];
	}
	return [{ text: `${name}: command not found. Try "help".`, tone: "error" }];
}