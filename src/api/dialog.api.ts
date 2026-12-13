import { command, isAvailable } from "@/api/tauri.api";
import { PickedFile, PickedFolder, PickedImage } from "@/interfaces/dialog.interface";
import { whileNativeDialog } from "@/utils/native-dialog.util";

export const dialogApi = {
	isAvailable,
	pickFiles: (title: string): Promise<PickedFile[]> => whileNativeDialog(() => command<PickedFile[]>("dialog_pick_files", { title })),
	pickFolder: (title: string): Promise<PickedFolder | null> => whileNativeDialog(() => command<PickedFolder | null>("dialog_pick_folder", { title })),
	pickImage: (title: string, filterName: string, maxBytes: number): Promise<PickedImage | null> => (
		whileNativeDialog(() => command<PickedImage | null>("dialog_pick_image", { title, filterName, maxBytes }))
	),
	saveText: (title: string, fileName: string, content: string): Promise<boolean> => (
		whileNativeDialog(() => command<boolean>("dialog_save_text", { title, fileName, content }))
	)
}