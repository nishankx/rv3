import React, { useState } from 'react';

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeUrl,
  afterUrl,
  beforeLabel = 'Before',
  afterLabel = 'After',
}) => {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-2">
      <div className="relative w-full h-64 sm:h-72 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 select-none">
        {/* After image (full width base) */}
        <img
          src={afterUrl}
          alt={afterLabel}
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Before image (clipped) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${position}%` }}
        >
          <img
            src={beforeUrl}
            alt={beforeLabel}
            className="w-full h-full object-cover max-w-none"
            style={{ width: '100%', height: '100%' }}
          />
        </div>

        {/* Divider line */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white text-slate-800 shadow-md flex items-center justify-center text-xs font-bold border border-slate-300">
            ⇄
          </div>
        </div>

        {/* Labels */}
        <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-slate-900/75 text-white text-xs font-semibold">
          {beforeLabel}
        </span>
        <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-emerald-700/85 text-white text-xs font-semibold">
          {afterLabel}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-xs font-medium text-slate-500">Before</span>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Before and after comparison slider"
          className="w-full accent-blue-600 cursor-pointer"
        />
        <span className="text-xs font-medium text-slate-500">After</span>
      </div>
    </div>
  );
};
