import { mocked } from "@/api/mock.api";
import { SdkDoc } from "@/interfaces/sdk.interface";
import { sdkDocsMock } from "@/mock/sdk.mock";

export const sdkApi = {
	docs: (): Promise<SdkDoc[]> => mocked(() => sdkDocsMock())
}