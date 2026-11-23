import { useEffect, useState } from "react";

const ERROR_HIDE_MS = 5_000;

export const useTimedError = () => {
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!error) return;
		const timer = setTimeout(() => setError(null), ERROR_HIDE_MS);
		return () => clearTimeout(timer);
	}, [error]);

	return [error, setError] as const;
}
