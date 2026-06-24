import { CheckCircle } from 'lucide-react';
import type { VerificationBadge } from '@/types';

interface VerificationBadgeProps {
  badge: VerificationBadge;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const badgeConfig = {
  green: {
    color: '#00D95F', // Instagram green checkmark color
    glow: 'drop-shadow(0_0_4px_rgba(0,217,95,0.4))',
    label: 'Royal Verified'
  },
  blue: {
    color: '#0095F6', // Instagram blue checkmark color
    glow: 'drop-shadow(0_0_4px_rgba(0,149,246,0.4))',
    label: 'Verified'
  },
  orange: {
    color: '#FF9800', // Orange checkmark
    glow: 'drop-shadow(0_0_4px_rgba(255,152,0,0.4))',
    label: 'Contributor'
  },
  red: {
    color: '#FF3040', // Red checkmark
    glow: 'drop-shadow(0_0_4px_rgba(255,48,64,0.4))',
    label: 'Special'
  }
};

const sizeConfig = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6'
};

export default function VerificationBadgeIcon({ badge, size = 'md', className = '' }: VerificationBadgeProps) {
  const config = badgeConfig[badge];
  const sizeClass = sizeConfig[size];

  return (
    <CheckCircle 
      className={`${sizeClass} ${className}`}
      style={{
        color: config.color,
        fill: config.color,
        filter: config.glow
      }}
      strokeWidth={2}
      aria-label={config.label}
    />
  );
}

export { badgeConfig };
