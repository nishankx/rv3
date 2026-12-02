import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  List,
  Loader2,
  Map as MapIcon,
  Sparkles,
  Upload,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { useGrievanceStore } from '../store/useGrievanceStore';
import { DEMO_IMAGES, LANDMARKS, OFFICERS, WARDS } from '../data/seed';
import { evaluateSLA } from '../services/sla';
import { AIVerificationResult, TicketStatus } from '../types';
import {
  AIBadge,
  PriorityBadge,
  SeverityBadge,
  StackedAvatars,
  StatusChip,
} from '../components/Badges';
import { SLARing } from '../components/SLARing';
import { LeafletMap } from '../components/LeafletMap';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';

export const OfficerDashboardPage: React.FC = () => {
  const {
    tickets,
    currentOfficerId,
    setCurrentOfficerId,
    simulatedNow,
    updateTicketStatus,
  } = useGrievanceStore();

  const [viewMode, setViewMode] = useState<'queue' | 'map'>('queue');
  const [statusFilter, setStatusFilter] = useState<string>('open');
  const [wardFilter, setWardFilter] = useState<string>('all');
  const [slaFilter, setSlaFilter] = useState<string>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string>('tkt-GRV-1042');

  const [nextStatus, setNextStatus] = useState<TicketStatus>('Resolved');
  const [remarks, setRemarks] = useState('');
  const [afterPhotoUrl, setAfterPhotoUrl] = useState<string | undefined>();
  const [afterPhotoName, setAfterPhotoName] = useState<string | undefined>();
  const [verifying, setVerifying] = useState(false);
  const [lastVerification, setLastVerification] =
    useState<AIVerificationResult | null>(null);

  const officer = OFFICERS.find((o) => o.id === currentOfficerId) ?? OFFICERS[0];

  const officerTickets = useMemo(() => {
    return tickets
      .filter((t) => t.assignedOfficerId === officer.id)
      .sort((a, b) => b.priority.total - a.priority.total);
  }, [tickets, officer.id]);

  const filteredTickets = useMemo(() => {
    return officerTickets.filter((t) => {
      if (statusFilter === 'open' && (t.status === 'Closed' || t.status === 'Resolved')) {
        return false;
      }
      if (statusFilter !== 'all' && statusFilter !== 'open' && t.status !== statusFilter) {
        return false;
      }
      if (wardFilter !== 'all' && t.wardId !== wardFilter) return false;
      if (slaFilter === 'at_risk') {
        const sla = evaluateSLA({
          priorityBand: t.priority.band,
          slaStartedAt: t.slaStartedAt,
          now: simulatedNow,
          isResolvedOrClosed: t.status === 'Resolved' || t.status === 'Closed',
        });
        if (!sla.shouldRemind50 && !sla.isBreached) return false;
      }
      return true;
    });
  }, [officerTickets, statusFilter, wardFilter, slaFilter, simulatedNow]);

  const selectedTicket =
    tickets.find((t) => t.id === selectedTicketId) ?? filteredTickets[0] ?? officerTickets[0];

  const openCount = officerTickets.filter(
    (t) => t.status !== 'Closed' && t.status !== 'Resolved'
  ).length;
  const p1Count = officerTickets.filter(
    (t) => t.priority.band === 'P1' && t.status !== 'Closed'
  ).length;
  const atRiskCount = officerTickets.filter((t) => {
    const s = evaluateSLA({
      priorityBand: t.priority.band,
      slaStartedAt: t.slaStartedAt,
      now: simulatedNow,
      isResolvedOrClosed: t.status === 'Resolved' || t.status === 'Closed',
    });
    return s.shouldRemind80 || s.isBreached;
  }).length;
  const resolvedCount = officerTickets.filter(
    (t) => t.status === 'Resolved' || t.status === 'Closed'
  ).length;

  const handleAfterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAfterPhotoUrl(URL.createObjectURL(file));
    setAfterPhotoName(file.name);
  };

  const handleWorkspaceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;

    if (nextStatus === 'Resolved') {
      setVerifying(true);
      setLastVerification(null);
      setTimeout(() => {
        const res = updateTicketStatus({
          ticketId: selectedTicket.id,
          status: 'Resolved',
          remarks: remarks || 'Work completed on site.',
          afterPhotoUrl: afterPhotoUrl ?? '/demo-images/pothole_after.svg',
          afterPhotoName: afterPhotoName ?? 'pothole_after.svg',
        });
        setVerifying(false);
        if (res?.verification) setLastVerification(res.verification);
      }, 2200);
    } else {
      updateTicketStatus({
        ticketId: selectedTicket.id,
        status: nextStatus,
        remarks,
      });
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-8">
      {/* Editorial Header with Vivid Aqueduct Background */}
      <div className="relative bg-[#F7EFF5] rounded-2xl border border-[#E7E2D8] overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-bottom pointer-events-none"
          style={{ backgroundImage: "url('/editorial/aqueduct-violet.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#FAF8F4]/95 via-[#FAF8F4]/82 to-[#FAF8F4]/25 pointer-events-none"
        />

        <div className="relative p-6 sm:p-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5C3473]">
              Field Dispatch · {officer.departmentName}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#162A2F] mt-1">
              Officer Workspace ·{' '}
              <span className="italic text-[#5C3473]">{officer.name}</span>
            </h1>
            <p className="text-sm text-[#455154] mt-1.5 max-w-xl">
              Priority-ranked repair queue with live SLA countdowns and AI visual
              verification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Select officer"
              value={currentOfficerId}
              onChange={(e) => setCurrentOfficerId(e.target.value)}
              className="rounded-full border border-[#D9D2C5] bg-white/90 px-4 py-2 text-xs font-medium text-[#162A2F]"
            >
              {OFFICERS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.departmentName})
                </option>
              ))}
            </select>

            <div className="inline-flex bg-[#EFEAE0]/90 p-0.5 rounded-full border border-[#E2DDD2]">
              <button
                onClick={() => setViewMode('queue')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                  viewMode === 'queue' ? 'bg-white text-[#162A2F] shadow-xs' : 'text-[#596366]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                Queue
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                  viewMode === 'map' ? 'bg-white text-[#162A2F] shadow-xs' : 'text-[#596366]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                Map
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Minimal Typographic KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Assigned Open', value: openCount, color: 'text-[#14535E]' },
          { label: 'P1 Critical', value: p1Count, color: 'text-[#A63232]' },
          { label: 'SLA At-Risk', value: atRiskCount, color: 'text-[#B46927]' },
          { label: 'Resolved / Closed', value: resolvedCount, color: 'text-[#1D6B52]' },
        ].map((c) => (
          <div
            key={c.label}
            className="bg-white rounded-2xl border border-[#E7E2D8] p-5"
          >
            <div className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#7D8587]">
              {c.label}
            </div>
            <div className={`font-serif text-4xl font-medium mt-1.5 ${c.color}`}>
              {c.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white px-4 py-3 rounded-2xl border border-[#E7E2D8]">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-full border border-[#D9D2C5] bg-[#FAF8F4] px-3.5 py-1.5 text-xs font-medium"
        >
          <option value="open">Open Tasks</option>
          <option value="all">All Statuses</option>
          <option value="Assigned">Assigned</option>
          <option value="In Progress">In Progress</option>
          <option value="Disputed">Disputed</option>
          <option value="Resolved">Resolved</option>
        </select>

        <select
          value={wardFilter}
          onChange={(e) => setWardFilter(e.target.value)}
          aria-label="Filter by ward"
          className="rounded-full border border-[#D9D2C5] bg-[#FAF8F4] px-3.5 py-1.5 text-xs font-medium"
        >
          <option value="all">All Wards</option>
          {WARDS.map((w) => (
            <option key={w.id} value={w.id}>
              Ward {w.number} — {w.name}
            </option>
          ))}
        </select>

        <select
          value={slaFilter}
          onChange={(e) => setSlaFilter(e.target.value)}
          aria-label="Filter by SLA risk"
          className="rounded-full border border-[#D9D2C5] bg-[#FAF8F4] px-3.5 py-1.5 text-xs font-medium"
        >
          <option value="all">All SLA Levels</option>
          <option value="at_risk">At-Risk / Breached (≥50%)</option>
        </select>

        <span className="ml-auto font-mono text-[11px] text-[#7D8587]">
          {filteredTickets.length} tasks
        </span>
      </div>

      {viewMode === 'map' ? (
        <div className="bg-white p-2.5 rounded-2xl border border-[#E7E2D8]">
          <LeafletMap
            heightClass="h-[500px]"
            tickets={filteredTickets}
            landmarks={LANDMARKS}
            onSelectTicket={(id) => {
              setSelectedTicketId(id);
              setViewMode('queue');
            }}
          />
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Task Queue */}
          <div className="lg:col-span-5 space-y-3">
            {filteredTickets.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E7E2D8] p-10 text-center text-sm text-[#677073]">
                No tasks match these filters.
              </div>
            ) : (
              filteredTickets.map((t) => {
                const active = selectedTicket?.id === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => {
                      setSelectedTicketId(t.id);
                      setLastVerification(t.verification ?? null);
                    }}
                    className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-white border-[#14535E] ring-2 ring-[#14535E]/15'
                        : 'bg-white border-[#E7E2D8] hover:border-[#C5BEB0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#14535E]">
                          #{t.code}
                        </span>
                        <PriorityBadge band={t.priority.band} score={t.priority.total} />
                      </div>
                      <StatusChip status={t.status} />
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#162A2F] leading-snug">
                      {t.title}
                    </h3>
                    <p className="text-xs text-[#596366] mt-1 truncate">{t.address}</p>
                    <div className="mt-3.5 pt-3 border-t border-[#EFEAE0] flex items-center justify-between">
                      <StackedAvatars reporters={t.reporters} maxShow={3} />
                      <SLARing
                        priorityBand={t.priority.band}
                        slaStartedAt={t.slaStartedAt}
                        now={simulatedNow}
                        isResolvedOrClosed={t.status === 'Resolved' || t.status === 'Closed'}
                        compact
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Ticket Workspace */}
          <div className="lg:col-span-7">
            {selectedTicket ? (
              <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 sm:p-7 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#14535E]">
                        #{selectedTicket.code}
                      </span>
                      <StatusChip status={selectedTicket.status} />
                      <SeverityBadge severity={selectedTicket.severity} />
                      <PriorityBadge
                        band={selectedTicket.priority.band}
                        score={selectedTicket.priority.total}
                      />
                    </div>
                    <h2 className="font-serif text-2xl font-semibold text-[#162A2F]">
                      {selectedTicket.title}
                    </h2>
                    <p className="text-xs text-[#596366]">
                      {selectedTicket.address} · {selectedTicket.reporters.length} citizen(s)
                    </p>
                  </div>
                  <Link
                    to={`/ticket/${selectedTicket.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#EFEAE0] border border-[#D9D2C5] text-xs font-medium text-[#162A2F]"
                  >
                    Full Detail
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {selectedTicket.beforePhotoUrl &&
                  (afterPhotoUrl || selectedTicket.afterPhotoUrl) && (
                    <BeforeAfterSlider
                      beforeUrl={selectedTicket.beforePhotoUrl}
                      afterUrl={afterPhotoUrl ?? selectedTicket.afterPhotoUrl!}
                      beforeLabel="Citizen Before"
                      afterLabel="Officer After"
                    />
                  )}

                <form
                  onSubmit={handleWorkspaceSubmit}
                  className="bg-[#FAF8F4] rounded-2xl border border-[#E7E2D8] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-semibold text-[#162A2F]">
                      Update Status &amp; Visual Verification
                    </h3>
                    <AIBadge label="AI Visual Diff" />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[#7D8587] mb-1">
                        Next Status
                      </label>
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value as TicketStatus)}
                        className="w-full rounded-xl border border-[#D9D2C5] bg-white px-3.5 py-2 text-sm font-medium"
                      >
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved (with After-Photo)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[#7D8587] mb-1">
                        Field Remarks
                      </label>
                      <input
                        type="text"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="e.g., Cold-mix asphalt laid & compacted"
                        className="w-full rounded-xl border border-[#D9D2C5] bg-white px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {nextStatus === 'Resolved' && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#D9D2C5] hover:bg-[#EFEAE0] text-xs font-medium cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          Upload After-Photo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleAfterUpload}
                            className="hidden"
                          />
                        </label>
                        <span className="font-mono text-[11px] text-[#7D8587]">
                          or sample:
                        </span>
                        {DEMO_IMAGES.filter(
                          (d) => d.kind === 'after' || d.kind === 'unrelated'
                        ).map((img) => (
                          <button
                            key={img.id}
                            type="button"
                            onClick={() => {
                              setAfterPhotoUrl(img.url);
                              setAfterPhotoName(img.filename);
                            }}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                              afterPhotoName === img.filename
                                ? 'bg-[#162A2F] text-white border-[#162A2F]'
                                : img.kind === 'unrelated'
                                  ? 'bg-[#FDF1F1] text-[#A63232] border-[#A63232]/25'
                                  : 'bg-[#EEF7F3] text-[#1D6B52] border-[#1D6B52]/25'
                            }`}
                          >
                            {img.label}
                          </button>
                        ))}
                      </div>
                      {afterPhotoName && (
                        <p className="font-mono text-[11px] text-[#596366]">
                          Attached · {afterPhotoName}
                        </p>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={verifying}
                    className="w-full py-3 rounded-full bg-[#162A2F] hover:bg-[#14535E] disabled:bg-[#9FB1B6] text-white text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    {verifying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Comparing Before &amp; After Photos…
                      </>
                    ) : nextStatus === 'Resolved' ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        Submit &amp; Run AI Verification
                      </>
                    ) : (
                      'Update Status'
                    )}
                  </button>
                </form>

                {lastVerification && (
                  <div
                    className={`p-4 rounded-2xl border flex items-start gap-3 ${
                      lastVerification.status === 'resolved'
                        ? 'bg-[#EEF7F3] border-[#1D6B52]/25 text-[#162A2F]'
                        : 'bg-[#FDF1F1] border-[#A63232]/25 text-[#7A2020]'
                    }`}
                  >
                    {lastVerification.status === 'resolved' ? (
                      <CheckCircle2 className="w-5 h-5 text-[#1D6B52] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-[#A63232] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-lg font-semibold">
                          {lastVerification.label}
                        </span>
                        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-white/90">
                          {lastVerification.confidence}%
                        </span>
                      </div>
                      <p className="text-xs mt-1 leading-relaxed">
                        {lastVerification.explanation}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#E7E2D8] p-12 text-center text-sm text-[#677073]">
                Select a ticket from the queue to inspect or update.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
