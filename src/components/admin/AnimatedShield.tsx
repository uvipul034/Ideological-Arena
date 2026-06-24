import { Shield } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function AnimatedShield() {
  const [colorIndex, setColorIndex] = useState(0);
  
  const colors = [
    '#712c9b', // Purple
    '#00ff99', // Neon green
    '#ff00ff', // Magenta
    '#00ffff', // Cyan
    '#ff6b6b', // Red
    '#4ecdc4', // Teal
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setColorIndex((prev) => (prev + 1) % colors.length);
    }, 2000); // Change color every 2 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center justify-center py-8">
      <div 
        className="relative animate-pulse-glow"
        style={{
          filter: `drop-shadow(0 0 20px ${colors[colorIndex]}) drop-shadow(0 0 40px ${colors[colorIndex]}40)`,
          transition: 'filter 1s ease-in-out'
        }}
      >
        <Shield 
          className="h-24 w-24 transition-colors duration-1000"
          style={{ 
            color: colors[colorIndex],
            strokeWidth: 2
          }}
          fill={`${colors[colorIndex]}20`}
        />
        <div 
          className="absolute inset-0 flex items-center justify-center text-2xl font-bold"
          style={{ 
            color: colors[colorIndex],
            textShadow: `0 0 10px ${colors[colorIndex]}`,
            transition: 'color 1s ease-in-out, text-shadow 1s ease-in-out'
          }}
        >
          IA
        </div>
      </div>
    </div>
  );
}
