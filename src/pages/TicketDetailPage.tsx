import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  Sparkles,
  User,
} from 'lucide-react';
import { useGrievanceStore } from '../store/useGrievanceStore';
import { LANDMARKS, OFFICERS } from '../data/seed';
import {
  AIBadge,
  PriorityBadge,
  SeverityBadge,
  StackedAvatars,
  StatusChip,
} from '../components/Badges';
import { SLARing } from '../components/SLARing';
import { PriorityBreakdownChart } from '../components/PriorityBreakdownChart';
import { EscalationChain } from '../components/EscalationChain';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { LeafletMap } from '../components/LeafletMap';

export const TicketDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    tickets,
    simulatedNow,
    role,
    confirmResolution,
    disputeResolution,
    reassignTicket,
  } = useGrievanceStore();

  const [showReporters, setShowReporters] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');

  const ticket = tickets.find((t) => t.id === id);

  if (!ticket) {
    return (
      <div className="max-w-4xl mx-auto px-5 py-16 text-center space-y-3">
        <h2 className="font-serif text-2xl font-semibold text-[#162A2F]">
          Ticket Not Found
        </h2>
        <Link to="/" className="text-sm text-[#14535E] font-medium hover:underline">
          ← Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10 space-y-6">
      <Link
        to={role === 'officer' ? '/officer' : role === 'admin' ? '/admin' : '/citizen/complaints'}
        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#596366] hover:text-[#162A2F]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Workspace
      </Link>

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-[#14535E]">
                #{ticket.code}
              </span>
              <StatusChip status={ticket.status} />
              <SeverityBadge severity={ticket.severity} />
              <PriorityBadge band={ticket.priority.band} score={ticket.priority.total} />
              <AIBadge label={`AI ${ticket.aiClassification.confidence}%`} />
            </div>
            <h1 className="font-serif text-3xl font-medium text-[#162A2F] leading-tight">
              {ticket.title}
            </h1>
            <p className="text-sm text-[#596366] leading-relaxed">{ticket.description}</p>
            <p className="text-xs text-[#596366] flex items-center gap-1.5 pt-1">
              <MapPin className="w-3.5 h-3.5 text-[#14535E]" />
              {ticket.address} · {ticket.departmentName} · Assigned to{' '}
              <strong className="text-[#162A2F]">{ticket.assignedOfficerName}</strong>
            </p>
          </div>

          <SLARing
            priorityBand={ticket.priority.band}
            slaStartedAt={ticket.slaStartedAt}
            now={simulatedNow}
            isResolvedOrClosed={ticket.status === 'Resolved' || ticket.status === 'Closed'}
          />
        </div>

        {/* Citizen Confirm / Dispute Bar */}
        {ticket.status === 'Resolved' && ticket.citizenConfirmation === 'pending' && (
          <div className="p-4 rounded-xl bg-[#EEF7F3] border border-[#1D6B52]/25 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#162A2F]">
                Marked resolved — please confirm or dispute.
              </div>
              <p className="text-xs text-[#596366]">
                Auto-closes in 72 simulated hours if no dispute is raised.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => confirmResolution(ticket.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D6B52] hover:bg-[#165541] text-white text-xs font-medium cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm Fixed
              </button>
              <button
                onClick={() => setDisputeOpen((d) => !d)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#A63232]/30 text-[#A63232] hover:bg-[#FDF1F1] text-xs font-medium cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Dispute
              </button>
            </div>
          </div>
        )}

        {disputeOpen && (
          <div className="p-4 rounded-xl bg-[#FDF1F1] border border-[#A63232]/25 space-y-2.5">
            <label className="block text-xs font-medium text-[#7A2020]">
              Reason for Disputing Closure (Reopens ticket &amp; notifies supervisor)
            </label>
            <input
              type="text"
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="e.g., Patch is incomplete and water still pooling"
              className="w-full rounded-xl border border-[#A63232]/30 bg-white px-3.5 py-2 text-sm"
            />
            <button
              onClick={() => {
                if (!disputeReason.trim()) return;
                disputeResolution(ticket.id, disputeReason.trim());
                setDisputeOpen(false);
                setDisputeReason('');
              }}
              className="px-5 py-2 rounded-full bg-[#A63232] text-white text-xs font-medium cursor-pointer"
            >
              Submit Dispute &amp; Reopen Ticket
            </button>
          </div>
        )}

        <div className="pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3">
          <StackedAvatars reporters={ticket.reporters} maxShow={6} />
          <div className="flex items-center gap-3">
            {role === 'admin' && (
              <select
                value={ticket.assignedOfficerId}
                onChange={(e) => reassignTicket(ticket.id, e.target.value)}
                aria-label="Reassign officer"
                className="rounded-full border border-[#D9D2C5] bg-[#FAF8F4] px-3 py-1.5 text-xs font-medium"
              >
                {OFFICERS.map((o) => (
                  <option key={o.id} value={o.id}>
                    Reassign: {o.name}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={() => setShowReporters((s) => !s)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#14535E] hover:underline cursor-pointer"
            >
              {showReporters ? 'Hide' : 'View'} all {ticket.reporters.length} reporters
              {showReporters ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {showReporters && (
          <div className="max-h-56 overflow-y-auto bg-[#FAF8F4] rounded-xl border border-[#E7E2D8] p-3.5 space-y-2">
            {ticket.reporters.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-xl p-3 border border-[#E7E2D8] flex items-start justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#162A2F]">{r.name}</span>
                  <p className="text-[#596366] mt-0.5">{r.comment}</p>
                </div>
                <span className="font-mono text-[10px] text-[#7D8587] whitespace-nowrap">
                  {new Date(r.reportedAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Visual Evidence */}
      {(ticket.beforePhotoUrl || ticket.verification) && (
        <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-4">
          <h3 className="font-serif text-xl font-semibold text-[#162A2F] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#5C3473]" />
            Visual Evidence &amp; AI Verification
          </h3>

          {ticket.beforePhotoUrl && ticket.afterPhotoUrl ? (
            <BeforeAfterSlider
              beforeUrl={ticket.beforePhotoUrl}
              afterUrl={ticket.afterPhotoUrl}
            />
          ) : ticket.beforePhotoUrl ? (
            <img
              src={ticket.beforePhotoUrl}
              alt="Reported issue"
              className="w-full max-h-64 object-cover rounded-xl border border-[#E7E2D8]"
            />
          ) : null}

          {ticket.verification && (
            <div className="p-4 rounded-xl bg-[#F6F0F8] border border-[#5C3473]/20 text-xs text-[#3C1E4E]">
              <strong>{ticket.verification.label}</strong> ({ticket.verification.confidence}%
              confidence) — {ticket.verification.explanation}
            </div>
          )}
        </div>
      )}

      <PriorityBreakdownChart priority={ticket.priority} />
      <EscalationChain
        level={ticket.escalationLevel}
        officerName={ticket.assignedOfficerName}
        departmentId={ticket.departmentId}
      />

      {/* Map + Vertical Timeline */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E7E2D8] p-5 space-y-3">
          <h3 className="font-serif text-xl font-semibold text-[#162A2F]">
            Location &amp; Nearby Landmarks
          </h3>
          <LeafletMap
            center={[ticket.lat, ticket.lng]}
            zoom={15}
            heightClass="h-64"
            tickets={[ticket]}
            landmarks={LANDMARKS}
          />
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E7E2D8] p-6">
          <h3 className="font-serif text-xl font-semibold text-[#162A2F] mb-5">
            Chronological Audit Timeline
          </h3>
          <ol className="relative border-l border-[#DCD5C7] ml-3 space-y-5">
            {ticket.timeline.map((ev) => (
              <li key={ev.id} className="ml-5">
                <span className="absolute -left-[6px] w-3 h-3 rounded-full bg-[#14535E] border-2 border-white" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#162A2F]">{ev.title}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#E7E2D8] text-[#596366] font-mono text-[10px] inline-flex items-center gap-1">
                    <User className="w-2.5 h-2.5" />
                    {ev.actor} · {ev.actorName}
                  </span>
                </div>
                <p className="text-xs text-[#596366] mt-1 leading-relaxed">
                  {ev.description}
                </p>
                <span className="font-mono text-[10px] text-[#7D8587]">
                  {new Date(ev.timestamp).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
};
