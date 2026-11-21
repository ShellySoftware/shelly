const BLOCKER_ID = "native-dialog-blocker";

export const whileNativeDialog = async <T>(open: () => Promise<T>): Promise<T> => {
	const root = document.getElementById("root");
	const blocker = document.createElement("div");
	blocker.id = BLOCKER_ID;
	blocker.className = "native-dialog-blocker";
	document.body.append(blocker);
	root?.setAttribute("inert", "");
	if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
	try {
		return await open();
	} finally {
		root?.removeAttribute("inert");
		blocker.remove();
	}
}