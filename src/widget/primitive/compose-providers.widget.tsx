import React, { PropsWithChildren } from "react";

interface ComposeProvidersWidgetProps extends PropsWithChildren {
	providers: React.ComponentType<PropsWithChildren>[];
}

export const ComposeProvidersWidget: React.FC<ComposeProvidersWidgetProps> = ({ providers, children }) => (
	<>
		{providers.reduceRight<React.ReactNode>((inner, Provider) => <Provider>{inner}</Provider>, children)}
	</>
);