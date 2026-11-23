import { request } from "@/api/http.api";
import { previewOr } from "@/api/mock.api";
import { Task, TaskRun } from "@/interfaces/tasks.interface";
import { taskRunMock, tasksMock } from "@/mock/tasks.mock";

export const tasksApi = {
	list: (): Promise<Task[]> => previewOr(() => request<Task[]>("GET", "/tasks"), () => tasksMock()),
	setEnabled: (id: string, isEnabled: boolean): Promise<boolean> => previewOr(
		() => request<{ isEnabled: boolean }>("POST", "/tasks/enabled", { id, isEnabled }).then(result => result.isEnabled), () => isEnabled, 500
	),
	run: (id: string): Promise<TaskRun> => previewOr(() => request<TaskRun>("POST", "/tasks/run", { id }), () => taskRunMock(id), 1800)
}