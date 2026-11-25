import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { Access } from "@/interfaces/access.interface";
import { accessMock } from "@/mock/access.mock";

export const accessApi = {
	get: (): Promise<Access> => previewOr(() => request<Access>("GET", "/access"), () => accessMock(), 500)
}