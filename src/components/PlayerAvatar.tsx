import React, { useState, useEffect } from 'react';
import { AVATAR_FRAMES } from '../constants/gameData';

interface PlayerAvatarProps {
  avatarUrl: string;
  frameId?: string;
  sizeClass?: string;
  textClass?: string;
  showFrame?: boolean;
  className?: string;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatarUrl,
  frameId = 'frame_default',
  sizeClass = 'w-10 h-10',
  textClass = 'text-lg',
  showFrame = true,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  // Reset error whenever avatarUrl changes so new photos always render immediately!
  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const frameMeta =
    AVATAR_FRAMES.find((f) => f.id === frameId) || AVATAR_FRAMES[0];

  const isImageSource =
    Boolean(avatarUrl) &&
    !imgError &&
    (avatarUrl.startsWith('http://') ||
      avatarUrl.startsWith('https://') ||
      avatarUrl.startsWith('data:image/') ||
      avatarUrl.startsWith('/'));

  return (
    <div
      className={`relative rounded-full overflow-hidden flex items-center justify-center shrink-0 select-none bg-gradient-to-b from-slate-800 to-slate-950 ${sizeClass} ${
        showFrame ? frameMeta.ringClass : ''
      } ${className}`}
    >
      {isImageSource ? (
        <img
          key={avatarUrl}
          src={avatarUrl}
          alt="Avatar"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className={`${textClass} leading-none`}>
          {avatarUrl && avatarUrl.length <= 4 ? avatarUrl : '🦁'}
        </span>
      )}
    </div>
  );
};
