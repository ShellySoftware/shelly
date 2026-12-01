import React from "react";

type IconProps = { size?: number; className?: string }

const strokeIcon = (name: string, body: React.ReactNode, isFilled = false) => {
	const Icon = React.memo<IconProps>(({ size = 24, className }) => (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill={isFilled ? "currentColor" : "none"}
			stroke={isFilled ? "none" : "currentColor"}
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden
			className={className}
			xmlns="http://www.w3.org/2000/svg"
		>
			{body}
		</svg>
	));
	Icon.displayName = name;
	return Icon;
}

export const ZoomInIcon = strokeIcon("ZoomInIcon", <><circle cx="11" cy="11" r="7" /><path d="M8 11h6M11 8v6M20 20l-4-4" /></>);
export const ZoomOutIcon = strokeIcon("ZoomOutIcon", <><circle cx="11" cy="11" r="7" /><path d="M8 11h6M20 20l-4-4" /></>);
export const RotateIcon = strokeIcon("RotateIcon", <><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></>);
export const InfoIcon = strokeIcon("InfoIcon", <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.01" /></>);
export const ArrowLeftIcon = strokeIcon("ArrowLeftIcon", <path d="M15 6l-6 6 6 6" />);
export const ArrowRightIcon = strokeIcon("ArrowRightIcon", <path d="M9 6l6 6-6 6" />);
export const PlayIcon = strokeIcon("PlayIcon", <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />, true);
export const PauseIcon = strokeIcon("PauseIcon", <><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></>, true);
export const PreviousIcon = strokeIcon("PreviousIcon", <path d="M7 6h2v12H7zM20 6v12l-9-6z" />, true);
export const NextIcon = strokeIcon("NextIcon", <path d="M15 6h2v12h-2zM4 6v12l9-6z" />, true);
export const BackIcon = strokeIcon("BackIcon", <><path d="M4 12a8 8 0 1 0 2.3-5.7" /><path d="M4 4v5h5" /></>);
export const ForwardIcon = strokeIcon("ForwardIcon", <><path d="M20 12a8 8 0 1 1-2.3-5.7" /><path d="M20 4v5h-5" /></>);
export const VolumeIcon = strokeIcon("VolumeIcon", <><path d="M4 10v4h4l5 4V6L8 10H4z" /><path d="M16 9a4 4 0 0 1 0 6" /></>);
export const MuteIcon = strokeIcon("MuteIcon", <><path d="M4 10v4h4l5 4V6L8 10H4z" /><path d="M17 10l4 4M21 10l-4 4" /></>);
export const FullscreenIcon = strokeIcon("FullscreenIcon", <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />);
export const PictureInPictureIcon = strokeIcon("PictureInPictureIcon", <><rect x="3" y="5" width="18" height="14" rx="2" /><rect x="12" y="11" width="6" height="5" rx="1" /></>);
export const SubtitlesIcon = strokeIcon("SubtitlesIcon", <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 13h4M13 13h4M7 16h6" /></>);
export const WrapIcon = strokeIcon("WrapIcon", <><path d="M4 6h16M4 12h13a3 3 0 0 1 0 6h-4M4 18h5" /><path d="M15 16l-2 2 2 2" /></>);
export const CopyIcon = strokeIcon("CopyIcon", <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>);
export const WireframeIcon = strokeIcon("WireframeIcon", <><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9" /></>);
export const ResetViewIcon = strokeIcon("ResetViewIcon", <><path d="M4 12a8 8 0 1 0 2.3-5.7" /><path d="M4 4v5h5" /><circle cx="12" cy="12" r="1.5" /></>);
export const FileIcon = strokeIcon("FileIcon", <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></>);
export const FolderIcon = strokeIcon("FolderIcon", <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4.6l2 2h8.4A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />);
export const LockIcon = strokeIcon("LockIcon", <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>);
export const MusicIcon = strokeIcon("MusicIcon", <><path d="M9 18V6l11-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>);