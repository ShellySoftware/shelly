export type AccessKind = "local" | "name" | "vpn";

export interface AccessAddress {
	kind: AccessKind;
	address: string;
	network: string | null;
}

export interface Access {
	id: string;
	name: string;
	addresses: AccessAddress[];
	vpn: "tailscale" | "other" | null;
}

export interface SavedServer {
	key: string;
	id: string | null;
	name: string | null;
	address: string;
	isCurrent: boolean;
	isSignedIn: boolean;
}

export interface FoundServer {
	id: string;
	name: string;
	address: string;
	version: string | null;
}