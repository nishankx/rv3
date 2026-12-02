import React from 'react';
import { PriorityBreakdown } from '../types';

const FACTOR_META = [
  { key: 'severity', label: 'Severity', max: 25, color: 'bg-[#A63232]' },
  { key: 'affectedCitizens', label: 'Citizens', max: 20, color: 'bg-[#14535E]' },
  { key: 'safetyRisk', label: 'Safety Risk', max: 20, color: 'bg-[#B46927]' },
  { key: 'schoolHospitalProximity', label: 'School / Hospital', max: 15, color: 'bg-[#5C3473]' },
  { key: 'ageDays', label: 'Days Open', max: 15, color: 'bg-[#7A6B5D]' },
  { key: 'repeatLocation', label: 'Repeat Site', max: 5, color: 'bg-[#1D6B52]' },
] as const;

export const PriorityBreakdownChart: React.FC<{
  priority: PriorityBreakdown;
}> = ({ priority }) => {
  return (
    <div className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#7D8587]">
            Transparent Weighting
          </span>
          <h4 className="font-serif text-xl font-semibold text-[#162A2F]">
            Priority Score Breakdown
          </h4>
          {priority.nearestLandmark && (
            <p className="text-xs text-[#596366] mt-0.5">
              Nearest {priority.nearestLandmark.type}: {priority.nearestLandmark.name} (
              {priority.nearestLandmark.distanceMeters}m)
            </p>
          )}
        </div>
        <div className="text-right">
          <span className="font-serif text-4xl font-semibold text-[#162A2F]">
            {priority.total}
          </span>
          <span className="font-mono text-xs text-[#7D8587]"> / 100</span>
        </div>
      </div>

      {/* Stacked bar */}
      <div className="w-full h-3 bg-[#EFEAE0] rounded-full overflow-hidden flex">
        {FACTOR_META.map((f) => {
          const val = priority.factors[f.key];
          if (val <= 0) return null;
          return (
            <div
              key={f.key}
              style={{ width: `${val}%` }}
              className={`${f.color} h-full transition-all duration-300`}
              title={`${f.label}: ${val}/${f.max}`}
            />
          );
        })}
      </div>

      {/* Individual factor cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
        {FACTOR_META.map((f) => {
          const val = priority.factors[f.key];
          return (
            <div
              key={f.key}
              className="bg-[#FAF8F4] rounded-xl p-3 border border-[#E7E2D8]"
            >
              <div className="flex items-center justify-between text-[11px] mb-1.5">
                <span className="text-[#596366] font-medium flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${f.color}`} />
                  {f.label}
                </span>
                <span className="font-mono font-semibold text-[#162A2F]">
                  {val}/{f.max}
                </span>
              </div>
              <div className="w-full h-1 bg-[#E7E2D8] rounded-full overflow-hidden">
                <div
                  className={`${f.color} h-full rounded-full`}
                  style={{ width: `${(val / f.max) * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
