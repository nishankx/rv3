import React from 'react';
import { ArrowRight, ShieldAlert, UserCheck } from 'lucide-react';
import { EscalationLevel } from '../types';
import { DEPARTMENTS } from '../data/seed';

export const EscalationChain: React.FC<{
  level: EscalationLevel;
  officerName: string;
  departmentId: string;
}> = ({ level, officerName, departmentId }) => {
  const dept = DEPARTMENTS.find((d) => d.id === departmentId) ?? DEPARTMENTS[0];

  const nodes = [
    { lvl: 0, title: 'Field Officer', name: officerName },
    { lvl: 1, title: 'L1 · Sr. Engineer', name: dept.seniorEngineerName.split('(')[0].trim() },
    { lvl: 2, title: 'L2 · Dept Head', name: dept.headName.split('(')[0].trim() },
    { lvl: 3, title: 'L3 · Commissioner', name: 'BBMP Commissioner' },
  ];

  return (
    <div className="bg-white border border-[#E7E2D8] rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h4 className="font-serif text-xl font-semibold text-[#162A2F] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#14535E]" />
          Accountability &amp; Escalation Chain
        </h4>
        <span
          className={`font-mono text-[11px] font-medium px-3 py-1 rounded-full ${
            level === 0
              ? 'bg-[#EEF7F3] text-[#1D6B52]'
              : 'bg-[#FDF1F1] text-[#A63232]'
          }`}
        >
          {level === 0 ? 'On Track' : `Escalated · Level ${level}`}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        {nodes.map((n, idx) => {
          const isReached = idx <= level;
          const isCurrent = idx === level;
          return (
            <React.Fragment key={n.lvl}>
              <div
                className={`flex-1 min-w-[130px] rounded-xl p-3 border text-xs transition-all ${
                  isCurrent && level > 0
                    ? 'bg-[#FDF1F1] border-[#A63232]/40 text-[#7A2020]'
                    : isReached
                      ? 'bg-[#EDF4F5] border-[#14535E]/25 text-[#162A2F]'
                      : 'bg-[#FAF8F4] border-[#E7E2D8] text-[#8E9698]'
                }`}
              >
                <div className="font-mono text-[10px] uppercase tracking-wider font-semibold flex items-center gap-1">
                  <UserCheck className="w-3 h-3 shrink-0" />
                  {n.title}
                </div>
                <div className="truncate mt-1 font-medium text-xs">{n.name}</div>
              </div>
              {idx < nodes.length - 1 && (
                <ArrowRight className="w-4 h-4 text-[#C5BEB0] shrink-0 hidden sm:block" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
