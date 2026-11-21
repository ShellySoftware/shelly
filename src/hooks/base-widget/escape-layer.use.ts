import { useEffect } from "react";
import { useLatest } from "@/hooks/latest.use";

export type EscapeLayerKind = "overlay" | "navigation";
export const OWNS_ESCAPE_ATTRIBUTE = "data-owns-escape";

let layerStack: symbol[] = [];
const overlayClose = new Map<symbol, () => void>();

const pushLayer = (kind: EscapeLayerKind, close: () => void): symbol => {
	const token = Symbol();
	layerStack.push(token);
	if (kind === "overlay") overlayClose.set(token, close);
	return token;
}

const popLayer = (token: symbol): void => {
	layerStack = layerStack.filter(existing => existing !== token);
	overlayClose.delete(token);
}

export const closeAllEscapeLayers = (): void => {
	[...layerStack].reverse().forEach(token => overlayClose.get(token)?.());
}

const isTopLayer = (token: symbol): boolean => {
	return layerStack[layerStack.length - 1] === token;
}

export const useEscapeToClose = (open: boolean, onClose: () => void, kind: EscapeLayerKind): void => {
	const onCloseRef = useLatest(onClose);

	useEffect(() => {
		if (!open) return;

		const token = pushLayer(kind, () => onCloseRef.current());

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			if (!isTopLayer(token)) return;
			if ((event.target as HTMLElement | null)?.closest?.(`[${OWNS_ESCAPE_ATTRIBUTE}]`)) return;

			event.stopPropagation();
			onCloseRef.current();
		}

		document.addEventListener("keydown", handleKeyDown, { capture: true });
		return () => {
			document.removeEventListener("keydown", handleKeyDown, { capture: true });
			popLayer(token);
		}
	}, [open, kind]);
}