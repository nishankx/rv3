import React from 'react';
import { Clock } from 'lucide-react';
import { PriorityBand } from '../types';
import { evaluateSLA } from '../services/sla';

interface SLARingProps {
  priorityBand: PriorityBand;
  slaStartedAt: number;
  now: number;
  isResolvedOrClosed: boolean;
  compact?: boolean;
}

export const SLARing: React.FC<SLARingProps> = ({
  priorityBand,
  slaStartedAt,
  now,
  isResolvedOrClosed,
  compact = false,
}) => {
  const sla = evaluateSLA({
    priorityBand,
    slaStartedAt,
    now,
    isResolvedOrClosed,
  });

  const radius = compact ? 16 : 22;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.min(100, Math.max(0, sla.percentElapsed));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

  const colorMap = {
    green: { stroke: '#1D6B52', text: 'text-[#1D6B52]' },
    amber: { stroke: '#B46927', text: 'text-[#B46927]' },
    red: { stroke: '#A63232', text: 'text-[#A63232]' },
  };
  const colors = isResolvedOrClosed
    ? { stroke: '#1D6B52', text: 'text-[#1D6B52]' }
    : colorMap[sla.healthColor];

  const size = compact ? 40 : 54;
  const center = size / 2;

  return (
    <div className="inline-flex items-center gap-2.5">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#E7E2D8"
            strokeWidth={compact ? 3 : 4}
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={colors.stroke}
            strokeWidth={compact ? 3 : 4}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <span className={`absolute font-mono text-[10px] font-semibold ${colors.text}`}>
          {isResolvedOrClosed ? '✓' : `${Math.min(999, sla.percentElapsed)}%`}
        </span>
      </div>
      <div className="flex flex-col">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#7D8587] flex items-center gap-1">
          <Clock className="w-2.5 h-2.5" />
          SLA {sla.slaHours}h
        </span>
        <span className={`text-xs font-semibold ${colors.text}`}>
          {isResolvedOrClosed ? 'Completed' : sla.formattedRemaining}
        </span>
      </div>
    </div>
  );
};
