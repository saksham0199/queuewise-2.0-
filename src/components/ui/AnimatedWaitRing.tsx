import React from 'react';
import { motion } from 'framer-motion';
import type { QueueCategory } from '../../types/queuewise';

interface AnimatedWaitRingProps {
  waitMinutes: number | null;
  category: QueueCategory | null;
  size?: number;
  subtitle?: string;
}

const CATEGORY_COLORS: Record<QueueCategory, { stroke: string; glow: string; text: string }> = {
  LOW: {
    stroke: '#10B981',
    glow: 'rgba(16, 185, 129, 0.35)',
    text: 'text-emerald-400',
  },
  MODERATE: {
    stroke: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.35)',
    text: 'text-amber-400',
  },
  HIGH: {
    stroke: '#EF4444',
    glow: 'rgba(239, 68, 68, 0.38)',
    text: 'text-rose-400',
  },
};

export const AnimatedWaitRing: React.FC<AnimatedWaitRingProps> = ({
  waitMinutes,
  category,
  size = 152,
  subtitle = 'Est. Wait',
}) => {
  const radius = (size - 18) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress =
    waitMinutes === null ? 0 : Math.min(1, Math.max(0.06, waitMinutes / 15));
  const strokeDashoffset = circumference * (1 - progress);
  const style = category
    ? CATEGORY_COLORS[category]
    : { stroke: '#64748B', glow: 'rgba(100,116,139,0.2)', text: 'text-[var(--text-muted)]' };

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        className="-rotate-90"
        style={{ filter: `drop-shadow(0 0 12px ${style.glow})` }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth={10}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={style.stroke}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
          {subtitle}
        </span>
        <span className={`font-mono-num text-2xl font-bold ${style.text}`}>
          {waitMinutes === null ? '—' : `${waitMinutes}m`}
        </span>
        {category && (
          <span className={`mt-0.5 text-[10px] font-semibold tracking-widest ${style.text}`}>
            {category}
          </span>
        )}
      </div>
    </div>
  );
};
