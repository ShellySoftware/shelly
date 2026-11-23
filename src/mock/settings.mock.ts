export const tunnelConnectMock = (token: string): { account: string } => {
	if (token.trim().length < 20) throw { status: 400, code: "tunnel-rejected", details: {} };
	return { account: "owner@example.com" }
}
