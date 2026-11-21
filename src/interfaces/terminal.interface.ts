export interface TerminalLine {
	text: string;
	tone: "plain" | "success" | "error" | "command";
}