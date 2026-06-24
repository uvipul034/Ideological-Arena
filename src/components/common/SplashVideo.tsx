import { useEffect, useRef, useState } from 'react';
import { X, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SplashVideoProps {
  userId: string;
  onDismiss: () => void;
}

const FLAG_KEY = (uid: string) => `splash_video_shown_${uid}`;

export function hasSplashBeenShown(userId: string): boolean {
  return localStorage.getItem(FLAG_KEY(userId)) === 'true';
}

export function SplashVideo({ userId, onDismiss }: SplashVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [countdown, setCountdown] = useState(5);
  const [canSkip, setCanSkip] = useState(false);

  useEffect(() => {
    // Start countdown after 2s
    const timer = setTimeout(() => setCanSkip(true), 2000);
    const tick = setInterval(() => setCountdown(c => Math.max(0, c - 1)), 1000);
    return () => { clearTimeout(timer); clearInterval(tick); };
  }, []);

  const dismiss = () => {
    localStorage.setItem(FLAG_KEY(userId), 'true');
    onDismiss();
  };

  const handleEnded = () => dismiss();

  return (
    <div className="fixed inset-0 z-[200] bg-black flex items-center justify-center">
      <video
        ref={videoRef}
        src="/iaa.mp4"
        autoPlay
        playsInline
        onEnded={handleEnded}
        className="w-full h-full object-cover"
      />
      {/* Skip button */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        {canSkip ? (
          <Button
            onClick={dismiss}
            variant="ghost"
            className="border border-white/60 text-white hover:bg-white/10 gap-2"
          >
            <SkipForward className="h-4 w-4" />
            Skip
          </Button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-black/50 border border-white/20 text-white text-sm">
            <span>Skip in {countdown}s</span>
          </div>
        )}
      </div>
      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/20">
        <div className="h-full bg-white/60 animate-[shrink_linear_forwards]" />
      </div>
    </div>
  );
}
