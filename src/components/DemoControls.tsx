import React, { useState } from 'react';
import { Clock, FastForward, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import { useGrievanceStore } from '../store/useGrievanceStore';

export const DemoControls: React.FC = () => {
  const { simulatedNow, advanceTime, resetDemoData } = useGrievanceStore();
  const [collapsed, setCollapsed] = useState(false);

  const simDate = new Date(simulatedNow);

  return (
    <div className="fixed bottom-4 right-4 z-40 max-w-xs w-full sm:w-auto">
      <div className="bg-[#162A2F] text-[#FAF8F4] rounded-2xl shadow-xl border border-[#2A454D] overflow-hidden">
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="w-full px-4 py-2.5 flex items-center justify-between gap-3 bg-[#112227] hover:bg-[#1A333A] transition-colors cursor-pointer"
        >
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F4EBCD] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Time Travel
          </span>
          {collapsed ? (
            <ChevronUp className="w-4 h-4 text-[#9FB1B6]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#9FB1B6]" />
          )}
        </button>

        {!collapsed && (
          <div className="p-3.5 space-y-3">
            <div className="text-xs text-[#C7D2D4] flex items-center justify-between">
              <span>Clock</span>
              <span className="font-mono font-medium text-[#F4EBCD]">
                {simDate.toLocaleDateString([], { month: 'short', day: 'numeric' })} ·{' '}
                {simDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: '+6h', hours: 6 },
                { label: '+1d', hours: 24 },
                { label: '+3d', hours: 72 },
                { label: '+1w', hours: 168 },
              ].map((btn) => (
                <button
                  key={btn.label}
                  onClick={() => advanceTime(btn.hours)}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[#14535E] hover:bg-[#1B6B79] font-mono text-[11px] font-medium transition-colors cursor-pointer"
                  title={`Advance simulated clock by ${btn.label}`}
                >
                  <FastForward className="w-3 h-3" />
                  {btn.label}
                </button>
              ))}
            </div>

            <button
              onClick={resetDemoData}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-transparent hover:bg-white/10 border border-white/15 text-[11px] font-medium text-[#DFD8C8] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Demo Data
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
