import { previewOr } from "@/api/mock.api";
import { command } from "@/api/tauri.api";
import { Computer, ComputerPart } from "@/interfaces/computer.interface";
import { computerMock } from "@/mock/computer.mock";

export const computerApi = {
	read: (parts: ComputerPart[]): Promise<Computer> => previewOr(() => command<Computer>("computer_read", { parts }), () => computerMock(parts), 0)
}