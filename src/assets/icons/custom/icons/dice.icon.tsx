import React, { useId } from "react";

export const DiceIcon = React.memo<{
	size?: number;
	className?: string;
}>(({ size = 24, className }) => {
	const mask = useId();

	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			aria-hidden
			className={className}
			xmlns="http://www.w3.org/2000/svg"
		>
			<mask id={mask}>
				<rect
					width={24}
					height={24}
					fill="white"
				/>
				<g fill="black">
					<ellipse
						cx={12}
						cy={6.75}
						rx={1.7}
						ry={0.9}
					/>
					<ellipse
						cx={5.3}
						cy={12.4}
						rx={0.95}
						ry={1.25}
						transform="rotate(-26 5.3 12.4)"
					/>
					<ellipse
						cx={8.7}
						cy={17.5}
						rx={0.95}
						ry={1.25}
						transform="rotate(-26 8.7 17.5)"
					/>
					<ellipse
						cx={18.75}
						cy={12.15}
						rx={0.95}
						ry={1.25}
						transform="rotate(26 18.75 12.15)"
					/>
					<ellipse
						cx={17}
						cy={14.8}
						rx={0.95}
						ry={1.25}
						transform="rotate(26 17 14.8)"
					/>
					<ellipse
						cx={15.25}
						cy={17.45}
						rx={0.95}
						ry={1.25}
						transform="rotate(26 15.25 17.45)"
					/>
				</g>
			</mask>
			<g
				fill="currentColor"
				stroke="currentColor"
				strokeWidth={1.6}
				strokeLinejoin="round"
				mask={`url(#${CSS.escape(mask)})`}
			>
				<path d="M12 3L19.6 6.9L12 10.5L4.4 6.9Z" />
				<path d="M3.4 8.9L10.6 12.4V20.9L3.4 17.1Z" />
				<path d="M20.6 8.9L13.4 12.4V20.9L20.6 17.1Z" />
			</g>
		</svg>
	);
});

DiceIcon.displayName = "DiceIcon";