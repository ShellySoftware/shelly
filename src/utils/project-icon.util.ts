import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Project } from "@/interfaces/projects.interface";
import { PROJECT_ICONS } from "@/routes/projects/parts/common.parts";

const SIDE = 256;
const PLATE = "#26272B";
const GLYPH = "#FFFFFF";

const pictureOf = (source: string): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
	const image = new Image();
	image.onload = () => resolve(image);
	image.onerror = () => reject(new Error("icon"));
	image.src = source;
});

const glyphOf = (project: Pick<Project, "icon">): string => {
	const markup = renderToStaticMarkup(React.createElement(PROJECT_ICONS[project.icon], { size: 150 })).replaceAll("currentColor", GLYPH);
	const svg = markup.includes("xmlns=") ? markup : markup.replace("<svg", "<svg xmlns=\"http://www.w3.org/2000/svg\"");
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const projectIconPng = async (project: Pick<Project, "icon" | "customLogo" | "siteLogo">): Promise<Uint8Array | null> => {
	const canvas = document.createElement("canvas");
	canvas.width = SIDE;
	canvas.height = SIDE;
	const context = canvas.getContext("2d");
	if (!context) return null;
	const logo = project.customLogo ?? project.siteLogo;
	if (logo) {
		const image = await pictureOf(logo);
		const scale = Math.min(SIDE / image.naturalWidth, SIDE / image.naturalHeight);
		const width = image.naturalWidth * scale;
		const height = image.naturalHeight * scale;
		context.drawImage(image, (SIDE - width) / 2, (SIDE - height) / 2, width, height);
	} else {
		context.fillStyle = PLATE;
		context.beginPath();
		context.roundRect(8, 8, SIDE - 16, SIDE - 16, 56);
		context.fill();
		const glyph = await pictureOf(glyphOf(project));
		context.drawImage(glyph, (SIDE - 150) / 2, (SIDE - 150) / 2, 150, 150);
	}
	const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
	return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
}