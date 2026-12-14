import React, { useEffect, useState } from "react";
import { computerApi } from "@/api/computer.api";
import { projectsApi } from "@/api/projects.api";
import { COMPUTER_PARTS, ComputerPart } from "@/interfaces/computer.interface";
import { Project } from "@/interfaces/projects.interface";

const FEED_MS = 1500;
const GRANTS_MS = 30_000;

const grantedParts = (project: Project): ComputerPart[] => COMPUTER_PARTS.filter(part => project.permissions.some(permission => permission.kind === "computer" && permission.target === part && permission.isGranted));

export const useComputerFeed = (project: string | null, frameRef: React.RefObject<HTMLIFrameElement | null>): void => {
	const [isWatched, setIsWatched] = useState(false);

	useEffect(() => {
		setIsWatched(false);
	}, [project]);

	useEffect(() => {
		const onMessage = (event: MessageEvent) => {
			if (!frameRef.current || event.source !== frameRef.current.contentWindow) return;
			const type = (event.data as { type?: unknown } | null)?.type;
			if (type === "shelly:computer-start" || type === "shelly:computer-stop") setIsWatched(type === "shelly:computer-start");
		}
		window.addEventListener("message", onMessage);
		return () => window.removeEventListener("message", onMessage);
	}, [frameRef]);

	useEffect(() => {
		if (!isWatched || !project) return;
		let isActive = true;
		let parts: ComputerPart[] = [];
		let grantsAt = 0;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const tick = async () => {
			if (Date.now() - grantsAt > GRANTS_MS) {
				grantsAt = Date.now();
				parts = await projectsApi.get(project).then(grantedParts, () => parts);
			}
			if (!document.hidden) {
				const data = parts.length > 0 ? await computerApi.read(parts).catch(() => null) : {};
				if (!isActive) return;
				if (data) frameRef.current?.contentWindow?.postMessage({ type: "shelly:computer", data, parts }, "*");
			}
			if (isActive) timer = setTimeout(() => void tick(), FEED_MS);
		}
		void tick();
		return () => {
			isActive = false;
			clearTimeout(timer);
		}
	}, [isWatched, project, frameRef]);
}