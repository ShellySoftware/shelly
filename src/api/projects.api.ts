import { mocked } from "@/api/mock.api";
import { Project, ProjectDeploy, ProjectDomain, ProjectFileChange, Projects, SettingValues } from "@/interfaces/projects.interface";
import { deployMock, domainCheckMock, domainMock, projectMock, projectsMock } from "@/mock/projects.mock";

export const projectsApi = {
	list: (): Promise<Projects> => mocked(() => projectsMock()),
	get: (id: string): Promise<Project> => mocked(() => projectMock(id)),
	save: (_id: string, values: SettingValues): Promise<SettingValues> => mocked(() => values, 700),
	setRunning: (_id: string, isRunning: boolean): Promise<boolean> => mocked(() => isRunning, 900),
	restart: (_id: string): Promise<number> => mocked(() => Date.now(), 1200),
	setLogo: (_id: string, logo: string | null): Promise<string | null> => mocked(() => logo, 600),
	deploy: (_id: string, version: string, changes: ProjectFileChange[]): Promise<ProjectDeploy> => mocked(() => deployMock(version, changes), 1600),
	setEndpointPublic: (_id: string, _endpoint: string, isPublic: boolean): Promise<boolean> => mocked(() => isPublic, 500),
	addDomain: (_id: string, name: string): Promise<ProjectDomain> => mocked(() => domainMock(name), 1000),
	checkDomain: (_id: string, name: string): Promise<ProjectDomain["state"]> => mocked(() => domainCheckMock(name), 1200),
	removeDomain: (_id: string, _name: string): Promise<void> => mocked(() => undefined, 700),
	setPermission: (_id: string, _permission: string, isGranted: boolean): Promise<boolean> => mocked(() => isGranted, 500)
}