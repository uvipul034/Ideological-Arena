import { useEffect, useState } from 'react';

export function LiveStatus() {
  const [isLive, setIsLive] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsLive(prev => !prev);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-3">
      <div className="relative">
        <div
          className={`w-3 h-3 rounded-full bg-accent transition-opacity duration-300 ${
            isLive ? 'opacity-100' : 'opacity-50'
          }`}
        />
        {isLive && (
          <div className="absolute inset-0 w-3 h-3 rounded-full bg-accent animate-ping opacity-75" />
        )}
      </div>
      <span className="text-sm font-medium glow-text">LIVE</span>
    </div>
  );
}
