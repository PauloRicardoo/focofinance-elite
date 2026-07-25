import React from 'react';

interface Props {
  onFinish: () => void;
}

export const SplashScreenVideo = ({ onFinish }: Props) => {
  return (
    <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center">
      <video
        autoPlay
        muted
        playsInline
        className="w-full h-full object-cover"
        onEnded={onFinish} // Quando o vídeo acabar, ele avisa o App.tsx
        src="/movies/intro.mp4" 
      />
    </div>
  );
};