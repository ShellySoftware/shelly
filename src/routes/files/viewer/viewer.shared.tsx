import clsx from "clsx";
import React, { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import viewerStyles from "./viewer.module.scss";
import { useLatest } from "@/hooks/latest.use";
import { FileEntry } from "@/interfaces/files.interface";
import { IconComponent } from "@/interfaces/base-widgets.interface";
import { ButtonIconWidget, LoaderSpinnerWidget, StyledTextWidget, TooltipWidget } from "@/widget";

export interface ViewerProps {
	url: string;
	entry: FileEntry;
	volume: string;
	siblings: FileEntry[];
	onOpen: (entry: FileEntry) => void;
	onReopen: () => void;
}

export class ViewerTooBigError extends Error {}

export const ViewerSlots = createContext<{ tools: HTMLElement | null; hint: HTMLElement | null }>({ tools: null, hint: null });

export const ViewerTools: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const { tools } = useContext(ViewerSlots);
	return tools ? createPortal(children, tools) : null;
}

ViewerTools.displayName = "Viewer.Tools";

export const ViewerHint: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const { hint } = useContext(ViewerSlots);
	return hint ? createPortal(children, hint) : null;
}

ViewerHint.displayName = "Viewer.Hint";

export const ViewerTool: React.FC<{ icon: IconComponent; label: string; isPressed?: boolean; isDisabled?: boolean; onClick: () => void }> = ({ icon, label, isPressed, isDisabled, onClick }) => (
	<TooltipWidget text={label}>
		<ButtonIconWidget
			variant="tertiary"
			icon={icon}
			label={label}
			size={18}
			isPressed={isPressed}
			isDisabled={isDisabled}
			className={clsx(
				viewerStyles.tool,
				{
					[viewerStyles["tool--pressed"]]: !!isPressed
				}
			)}
			onClick={onClick}
		/>
	</TooltipWidget>
);

ViewerTool.displayName = "Viewer.Tool";

export const ViewerSeparator: React.FC = () => (
	<span
		aria-hidden
		className={viewerStyles.separator}
	/>
);

ViewerSeparator.displayName = "Viewer.Separator";

export const ViewerLoading: React.FC<{ text?: string }> = ({ text }) => (
	<div className={viewerStyles.center}>
		<LoaderSpinnerWidget
			size={28}
			borderWidth={3}
		/>
		{text && (
			<StyledTextWidget
				size="s12"
				weight="w400"
				className={viewerStyles.muted}
			>
				{text}
			</StyledTextWidget>
		)}
	</div>
);

ViewerLoading.displayName = "Viewer.Loading";

export const ViewerMessage: React.FC<{ text: string; children?: React.ReactNode }> = ({ text, children }) => (
	<div className={viewerStyles.center}>
		<StyledTextWidget
			size="s14"
			weight="w400"
			className={viewerStyles.message}
		>
			{text}
		</StyledTextWidget>
		{children}
	</div>
);

ViewerMessage.displayName = "Viewer.Message";

export const fetchBytes = async (url: string, sizeBytes: number, limit: number): Promise<ArrayBuffer> => {
	if (sizeBytes > limit) throw new ViewerTooBigError();
	const response = await fetch(url);
	if (!response.ok) throw new Error(`status ${response.status}`);
	return response.arrayBuffer();
}

export const fetchRange = async (url: string, start: number, end: number): Promise<Uint8Array> => {
	const response = await fetch(url, { headers: { range: `bytes=${start}-${end}` } });
	if (!response.ok) throw new Error(`status ${response.status}`);
	return new Uint8Array(await response.arrayBuffer());
}

export const fetchText = async (url: string, limit: number): Promise<string> => {
	const bytes = await fetchRange(url, 0, limit - 1);
	return new TextDecoder("utf-8").decode(bytes);
}

export const folderOf = (path: string): string => (path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "");

export const decodeLoose = (value: string): string => {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
}

export const resolvePath = (folder: string, relative: string): string | null => {
	if (/^[a-z][a-z0-9+.-]*:/i.test(relative) || relative.startsWith("//") || relative.startsWith("#")) return null;
	const parts = relative.startsWith("/") ? [] : folder.split("/").filter(Boolean);
	for (const part of decodeLoose(relative.split(/[?#]/)[0]).split("/")) {
		if (part === "..") parts.pop();
		else if (part && part !== ".") parts.push(part);
	}
	return parts.join("/");
}

export const copyText = (text: string): void => void navigator.clipboard.writeText(text).catch(() => undefined);

export interface MediaState {
	time: number;
	duration: number;
	buffered: number;
	isPlaying: boolean;
}

const MEDIA_EVENTS = ["loadedmetadata", "durationchange", "timeupdate", "play", "playing", "pause", "progress", "seeked", "emptied"];

export const useMediaState = (ref: React.RefObject<HTMLMediaElement | null>, source: string, handlers: { onReady?: (element: HTMLMediaElement) => void; onEnded?: () => void; onError?: () => void }): MediaState => {
	const [state, setState] = useState<MediaState>({ time: 0, duration: 0, buffered: 0, isPlaying: false });
	const handlersRef = useLatest(handlers);

	useEffect(() => {
		const element = ref.current;
		if (!element) return;
		let isReady = false;
		const sync = () => {
			const ranges = element.buffered;
			setState({
				time: element.currentTime,
				duration: Number.isFinite(element.duration) ? element.duration : 0,
				buffered: ranges.length ? ranges.end(ranges.length - 1) : 0,
				isPlaying: !element.paused && !element.ended
			});
			if (!isReady && element.readyState >= HTMLMediaElement.HAVE_METADATA) {
				isReady = true;
				handlersRef.current.onReady?.(element);
			}
		}
		const end = () => {
			sync();
			handlersRef.current.onEnded?.();
		}
		const fail = () => handlersRef.current.onError?.();
		MEDIA_EVENTS.forEach(name => element.addEventListener(name, sync));
		element.addEventListener("ended", end);
		element.addEventListener("error", fail);
		if (element.error) fail();
		sync();
		return () => {
			MEDIA_EVENTS.forEach(name => element.removeEventListener(name, sync));
			element.removeEventListener("ended", end);
			element.removeEventListener("error", fail);
		}
	}, [ref, source]);

	return state;
}