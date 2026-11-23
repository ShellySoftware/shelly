import { previewOr } from "@/api/mock.api";
import { projectsApi } from "@/api/projects.api";
import { Overview } from "@/interfaces/overview.interface";
import { overviewMock } from "@/mock/overview.mock";

const withRealProjects = async (): Promise<Overview> => {
	const base = overviewMock();
	const { projects } = await projectsApi.list();
	return {
		...base,
		stats: { ...base.stats, projectsRunning: projects.filter(project => project.isRunning).length, projectsTotal: projects.length },
		projects: projects.map(project => ({
			id: project.id,
			icon: project.icon,
			logo: project.customLogo ?? project.siteLogo,
			name: project.name,
			description: project.description,
			isRunning: project.isRunning
		}))
	}
}

export const overviewApi = {
	get: (): Promise<Overview> => previewOr(withRealProjects, () => overviewMock())
}