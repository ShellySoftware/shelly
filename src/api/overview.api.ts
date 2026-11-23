import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { Overview } from "@/interfaces/overview.interface";
import { overviewMock } from "@/mock/overview.mock";

export const overviewApi = {
	get: (): Promise<Overview> => previewOr(() => request<Overview>("GET", "/overview"), () => overviewMock())
}