import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, ArrowRight, PlusCircle } from 'lucide-react';
import { useGrievanceStore } from '../store/useGrievanceStore';
import { PriorityBadge, StackedAvatars, StatusChip } from '../components/Badges';
import { SLARing } from '../components/SLARing';

export const CitizenComplaintsPage: React.FC = () => {
  const {
    tickets,
    currentCitizenName,
    simulatedNow,
    confirmResolution,
    disputeResolution,
  } = useGrievanceStore();

  const [disputeTicketId, setDisputeTicketId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  const myTickets = tickets.filter((t) =>
    t.reporters.some((r) => r.name === currentCitizenName)
  );

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-64 bg-cover bg-left-top opacity-75 pointer-events-none"
        style={{ backgroundImage: "url('/editorial/victory-plum.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-[#FAF8F4]/25 via-[#FAF8F4]/70 to-[#FAF8F4] pointer-events-none"
      />
      <div className="relative max-w-5xl mx-auto px-5 py-10 sm:py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E7E2D8]">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#14535E]">
            Citizen Ledger · {currentCitizenName}
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#162A2F] mt-1">
            My <span className="italic text-[#14535E]">Complaints</span>
          </h1>
          <p className="text-sm text-[#596366] mt-1">
            Track live SLA progress and verify completed municipal work.
          </p>
        </div>
        <Link
          to="/citizen"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#162A2F] hover:bg-[#14535E] text-[#FAF8F4] text-xs font-medium transition-colors"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          New Report
        </Link>
      </div>

      {myTickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E2D8] p-12 text-center space-y-4">
          <p className="text-[#596366] text-sm">
            You haven&apos;t submitted or joined any complaints yet.
          </p>
          <Link
            to="/citizen"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#162A2F] text-white text-xs font-medium"
          >
            Report an Issue
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {myTickets.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-4 hover:border-[#14535E]/40 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#14535E]">
                      #{t.code}
                    </span>
                    <StatusChip status={t.status} />
                    <PriorityBadge band={t.priority.band} score={t.priority.total} />
                  </div>
                  <Link
                    to={`/ticket/${t.id}`}
                    className="block font-serif text-xl font-semibold text-[#162A2F] hover:text-[#14535E] transition-colors"
                  >
                    {t.title}
                  </Link>
                  <p className="text-xs text-[#596366]">
                    {t.category} · {t.address}
                  </p>
                </div>

                <SLARing
                  priorityBand={t.priority.band}
                  slaStartedAt={t.slaStartedAt}
                  now={simulatedNow}
                  isResolvedOrClosed={t.status === 'Resolved' || t.status === 'Closed'}
                  compact
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFEAE0]">
                <StackedAvatars reporters={t.reporters} />

                <div className="flex flex-wrap items-center gap-2">
                  {t.status === 'Resolved' && t.citizenConfirmation === 'pending' && (
                    <>
                      <button
                        onClick={() => confirmResolution(t.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#1D6B52] hover:bg-[#165541] text-white text-xs font-medium cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirm Resolved
                      </button>
                      <button
                        onClick={() => setDisputeTicketId(t.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FDF1F1] hover:bg-[#FADADA] text-[#A63232] border border-[#A63232]/25 text-xs font-medium cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Dispute
                      </button>
                    </>
                  )}
                  <Link
                    to={`/ticket/${t.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#EFEAE0] border border-[#D9D2C5] text-[#162A2F] text-xs font-medium"
                  >
                    Inspect
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {disputeTicketId === t.id && (
                <div className="p-4 rounded-xl bg-[#FDF1F1] border border-[#A63232]/25 space-y-3">
                  <label className="block text-xs font-medium text-[#7A2020]">
                    Reason for disputing resolution
                  </label>
                  <input
                    type="text"
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    placeholder="e.g., Patch washed away in rain, pothole still dangerous"
                    className="w-full rounded-xl border border-[#A63232]/30 bg-white px-3.5 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        if (!disputeReason.trim()) return;
                        disputeResolution(t.id, disputeReason.trim());
                        setDisputeTicketId(null);
                        setDisputeReason('');
                      }}
                      className="px-4 py-1.5 rounded-full bg-[#A63232] text-white text-xs font-medium cursor-pointer"
                    >
                      Submit Dispute &amp; Reopen
                    </button>
                    <button
                      onClick={() => setDisputeTicketId(null)}
                      className="px-4 py-1.5 rounded-full bg-white border border-[#D9D2C5] text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
};
