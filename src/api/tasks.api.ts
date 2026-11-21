import { mocked } from "@/api/mock.api";
import { Task, TaskRun } from "@/interfaces/tasks.interface";
import { taskRunMock, tasksMock } from "@/mock/tasks.mock";

export const tasksApi = {
	list: (): Promise<Task[]> => mocked(() => tasksMock()),
	setEnabled: (_id: string, isEnabled: boolean): Promise<boolean> => mocked(() => isEnabled, 500),
	run: (id: string): Promise<TaskRun> => mocked(() => taskRunMock(id), 1800)
}