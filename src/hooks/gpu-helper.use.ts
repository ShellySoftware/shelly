import { useEffect, useState } from "react";
import { gpuHelperApi } from "@/api/gpu-helper.api";
import { GpuHelperStatus } from "@/interfaces/gpu.interface";

export const useGpuHelper = () => {
	const [status, setStatus] = useState<GpuHelperStatus | null>(null);

	useEffect(() => {
		void gpuHelperApi.status().then(setStatus).catch(() => undefined);
		return gpuHelperApi.onChanged(setStatus);
	}, []);

	const apply = (action: Promise<GpuHelperStatus>) => {
		void action.then(setStatus).catch(() => undefined);
	}

	return { status, apply }
}