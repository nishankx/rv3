import React from 'react';
import { Sparkles } from 'lucide-react';
import { LinkedReporter, PriorityBand, Severity, TicketStatus } from '../types';

export const SeverityBadge: React.FC<{ severity: Severity }> = ({ severity }) => {
  const styles: Record<Severity, string> = {
    Low: 'bg-[#EEF7F3] text-[#1D6B52] border-[#1D6B52]/20',
    Medium: 'bg-[#FDF6EC] text-[#9A5B1D] border-[#B46927]/25',
    High: 'bg-[#FCEFE6] text-[#A84A1C] border-[#C85A23]/25',
    Critical: 'bg-[#FDF1F1] text-[#A63232] border-[#A63232]/25',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-mono text-[11px] font-medium border ${styles[severity]}`}
    >
      {severity}
    </span>
  );
};

export const PriorityBadge: React.FC<{ band: PriorityBand; score?: number }> = ({
  band,
  score,
}) => {
  const styles: Record<PriorityBand, string> = {
    P1: 'bg-[#A63232] text-[#FAF8F4]',
    P2: 'bg-[#B46927] text-[#FAF8F4]',
    P3: 'bg-[#14535E] text-[#FAF8F4]',
    P4: 'bg-[#677073] text-[#FAF8F4]',
  };
  const labels: Record<PriorityBand, string> = {
    P1: 'P1 Critical',
    P2: 'P2 High',
    P3: 'P3 Medium',
    P4: 'P4 Low',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[11px] font-medium ${styles[band]}`}
    >
      {labels[band]}
      {score !== undefined && <span className="opacity-80">· {score}</span>}
    </span>
  );
};

export const StatusChip: React.FC<{ status: TicketStatus }> = ({ status }) => {
  const styles: Record<TicketStatus, string> = {
    Submitted: 'bg-[#EFEAE0] text-[#596366] border-[#DCD5C7]',
    Assigned: 'bg-[#EDF4F5] text-[#14535E] border-[#14535E]/20',
    'In Progress': 'bg-[#F6F0F8] text-[#5C3473] border-[#5C3473]/25',
    Resolved: 'bg-[#EEF7F3] text-[#1D6B52] border-[#1D6B52]/25',
    Closed: 'bg-[#F2F6F4] text-[#355E4E] border-[#355E4E]/20',
    Disputed: 'bg-[#FDF1F1] text-[#A63232] border-[#A63232]/25',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${styles[status]}`}
    >
      {status}
    </span>
  );
};

export const AIBadge: React.FC<{ label?: string }> = ({
  label = 'AI-generated, editable',
}) => (
  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] tracking-wide bg-[#F6F0F8] text-[#5C3473] border border-[#5C3473]/20">
    <Sparkles className="w-3 h-3" />
    {label}
  </span>
);

export const StackedAvatars: React.FC<{
  reporters: LinkedReporter[];
  maxShow?: number;
}> = ({ reporters, maxShow = 4 }) => {
  const visible = reporters.slice(0, maxShow);
  const extra = reporters.length - visible.length;
  const mutedTones = ['#14535E', '#5C3473', '#2E5A63', '#7A4C6B'];
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex -space-x-2">
        {visible.map((r, idx) => (
          <div
            key={r.id}
            title={r.name}
            style={{ backgroundColor: mutedTones[idx % mutedTones.length] }}
            className="w-7 h-7 rounded-full border-2 border-[#FAF8F4] flex items-center justify-center font-mono text-[10px] font-semibold text-[#FAF8F4]"
          >
            {r.name
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)}
          </div>
        ))}
        {extra > 0 && (
          <div className="w-7 h-7 rounded-full border-2 border-[#FAF8F4] bg-[#162A2F] flex items-center justify-center font-mono text-[10px] font-semibold text-[#F4EBCD]">
            +{extra}
          </div>
        )}
      </div>
      <span className="text-xs text-[#596366]">
        Reported by <strong className="font-semibold text-[#162A2F]">{reporters.length}</strong>{' '}
        {reporters.length === 1 ? 'citizen' : 'citizens'}
      </span>
    </div>
  );
};
