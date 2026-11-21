import { mocked } from "@/api/mock.api";
import { Overview } from "@/interfaces/overview.interface";
import { overviewMock } from "@/mock/overview.mock";

export const overviewApi = {
	get: (): Promise<Overview> => mocked(() => overviewMock())
}