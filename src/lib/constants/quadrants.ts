import type { QuadrantInfo, QuadrantType } from '@/types';

export const QUADRANT_INFO: Record<QuadrantType, QuadrantInfo> = {
  DDS: {
    name: 'DDS',
    fullName: 'Deep Dank Scholar',
    color: '#4CAF50',
    description: 'Deep understanding with creative expression'
  },
  PNS: {
    name: 'PNS',
    fullName: 'Pure Normie Strategist',
    color: '#2196F3',
    description: 'Strategic thinking with mainstream appeal'
  },
  CML: {
    name: 'CML',
    fullName: 'Casual Memelord',
    color: '#FF9800',
    description: 'Casual engagement with meme culture'
  },
  MV: {
    name: 'MV',
    fullName: 'Mainstream Voter',
    color: '#f44336',
    description: 'Mainstream perspective and engagement'
  }
};
