import { useEffect } from "react";
import { useCachedState } from "@/hooks/cached-state.use";
import { gpuHelperApi } from "@/api/gpu-helper.api";
import { GpuHelperStatus } from "@/interfaces/gpu.interface";

export const useGpuHelper = () => {
	const [status, setStatus] = useCachedState<GpuHelperStatus>("gpu-helper");

	useEffect(() => {
		void gpuHelperApi.status().then(setStatus).catch(() => undefined);
		return gpuHelperApi.onChanged(setStatus);
	}, []);

	const apply = (action: Promise<GpuHelperStatus>) => {
		void action.then(setStatus).catch(() => undefined);
	}

	return { status, apply }
}