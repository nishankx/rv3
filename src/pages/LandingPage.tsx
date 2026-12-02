import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, Play } from 'lucide-react';
import { useGrievanceStore } from '../store/useGrievanceStore';

export const LandingPage: React.FC = () => {
  const { tickets, setRole, startGuidedDemo } = useGrievanceStore();
  const navigate = useNavigate();

  const totalRawReports = tickets.reduce((acc, t) => acc + t.reporters.length, 0);
  const resolvedCount = tickets.filter(
    (t) => t.status === 'Resolved' || t.status === 'Closed'
  ).length;
  const openCount = tickets.length - resolvedCount;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAF8F4]">
      {/* Editorial Hero: Caryatids vivid on the left, typography over light sky on the right */}
      <section className="relative overflow-hidden border-b border-[#E7E2D8]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-left-top pointer-events-none"
          style={{ backgroundImage: "url('/editorial/caryatids-teal.jpg')" }}
        />
        {/* Gentle scrim on the right half so the left Caryatids remain bold & full-contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#FAF8F4]/15 via-[#FAF8F4]/80 to-[#FAF8F4]/95 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#FAF8F4] to-transparent pointer-events-none"
        />

        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="lg:ml-auto max-w-xl space-y-7 bg-[#FAF8F4]/70 lg:bg-transparent backdrop-blur-[2px] lg:backdrop-blur-none p-6 sm:p-8 lg:p-0 rounded-2xl">
            <div className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#14535E]">
              <span className="w-6 h-px bg-[#14535E]" />
              Bengaluru Civic Redressal · AI Triage
            </div>

            <h1 className="font-serif text-5xl sm:text-6xl lg:text-[4.5rem] font-medium text-[#162A2F] leading-[1.03] tracking-tight">
              Report clearly.{' '}
              <span className="italic font-normal text-[#14535E]">
                Resolve with proof.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#2C3E42] leading-relaxed font-normal">
              A calm, intelligent civic platform. Citizens report potholes, waste,
              streetlights, or leaks using photo, voice, or text—while AI classifies,
              deduplicates nearby reports, scores priority, and verifies repairs.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <button
                onClick={() => {
                  setRole('citizen');
                  navigate('/citizen');
                }}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#162A2F] hover:bg-[#14535E] text-[#FAF8F4] text-sm font-medium transition-colors cursor-pointer shadow-sm"
              >
                Report an Issue
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  startGuidedDemo();
                  setRole('citizen');
                  navigate('/citizen');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/90 hover:bg-[#5C3473] text-[#5C3473] hover:text-white border border-[#5C3473]/30 text-sm font-medium transition-all cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Start Guided Tour
              </button>

              <button
                onClick={() => {
                  setRole('citizen');
                  navigate('/citizen/map');
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/90 hover:bg-white text-[#162A2F] border border-[#D9D2C5] text-sm font-medium transition-colors cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-[#14535E]" />
                City Map
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Minimalist Typographic Metrics Strip */}
      <section className="border-b border-[#E7E2D8] bg-white/80">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 lg:divide-x lg:divide-[#E7E2D8]">
          {[
            {
              num: totalRawReports,
              label: 'Raw Citizen Reports',
              sub: `Merged into ${tickets.length} unique tickets`,
            },
            {
              num: openCount,
              label: 'Active Grievances',
              sub: 'Monitored by live SLA clocks',
            },
            {
              num: resolvedCount,
              label: 'Verified Repairs',
              sub: 'Checked via Before/After diff',
            },
            {
              num: '18.4h',
              label: 'Mean Resolution',
              sub: '42% faster via auto-routing',
            },
          ].map((m, i) => (
            <div key={m.label} className={i > 0 ? 'lg:pl-8' : ''}>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7D8587]">
                {m.label}
              </div>
              <div className="font-serif text-4xl sm:text-5xl font-medium text-[#162A2F] mt-1.5">
                {m.num}
              </div>
              <p className="text-xs text-[#596366] mt-1.5">{m.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Three Portals with High-Clarity Monotonic Background Artwork */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5C3473]">
              Unified Architecture
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#162A2F] mt-1">
              Three perspectives, <span className="italic">one ledger of truth.</span>
            </h2>
          </div>
          <p className="text-xs text-[#677073] max-w-sm leading-relaxed">
            Switch personas anytime from the top bar without signing out. Every
            action persists locally in your browser.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-7">
          {/* Card 1: Winged Victory (sculpture left, pale blush sky right -> text anchored bottom/right) */}
          <article
            onClick={() => {
              setRole('citizen');
              navigate('/citizen');
            }}
            className="group relative overflow-hidden rounded-2xl border border-[#E7E2D8] p-7 min-h-[340px] flex flex-col justify-between hover:border-[#5C3473]/50 transition-all cursor-pointer bg-[#F5E4E0]"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-left-top group-hover:scale-105 transition-transform duration-700 pointer-events-none"
              style={{ backgroundImage: "url('/editorial/victory-plum.jpg')" }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#FAF8F4]/95 via-[#FAF8F4]/65 to-[#FAF8F4]/10 pointer-events-none"
            />

            <div className="relative flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em]">
              <span className="px-2.5 py-1 rounded-full bg-white/85 text-[#5C3473] font-semibold">
                01 · Citizen
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/85 text-[#162A2F] font-medium">
                Priya Sharma
              </span>
            </div>

            <div className="relative space-y-2.5 pt-24">
              <h3 className="font-serif text-3xl font-semibold text-[#162A2F]">
                Citizen Portal
              </h3>
              <p className="text-sm text-[#2C3E42] leading-relaxed">
                Submit photos, voice notes, or text. See AI reasoning, automatic
                duplicate merging, and confirm repairs.
              </p>
              <div className="pt-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#5C3473] group-hover:gap-3 transition-all">
                  Open Citizen View
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </article>

          {/* Card 2: Aqueduct (pale lavender sky top/center, violet arches bottom) */}
          <article
            onClick={() => {
              setRole('officer');
              navigate('/officer');
            }}
            className="group relative overflow-hidden rounded-2xl border border-[#E7E2D8] p-7 min-h-[340px] flex flex-col justify-between hover:border-[#5C3473]/50 transition-all cursor-pointer bg-[#F7EFF5]"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-bottom group-hover:scale-105 transition-transform duration-700 pointer-events-none"
              style={{ backgroundImage: "url('/editorial/aqueduct-violet.jpg')" }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#FAF8F4]/88 via-[#FAF8F4]/72 to-[#2E1445]/25 pointer-events-none"
            />

            <div className="relative space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em]">
                <span className="px-2.5 py-1 rounded-full bg-white/85 text-[#5C3473] font-semibold">
                  02 · Officer
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/85 text-[#162A2F] font-medium">
                  Ravi Kumar
                </span>
              </div>
              <h3 className="font-serif text-3xl font-semibold text-[#162A2F] pt-3">
                Officer Workspace
              </h3>
              <p className="text-sm text-[#2C3E42] leading-relaxed">
                Work a priority-scored queue, monitor SLA countdowns, upload
                after-photos, and run visual AI verification.
              </p>
            </div>

            <div className="relative pt-12">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 text-xs font-semibold text-[#5C3473] group-hover:gap-3 transition-all shadow-xs">
                Open Officer View
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </article>

          {/* Card 3: Sovereign Teal Bust (bust right, deep teal left) */}
          <article
            onClick={() => {
              setRole('admin');
              navigate('/admin');
            }}
            className="group relative overflow-hidden rounded-2xl border border-[#E7E2D8] p-7 min-h-[340px] flex flex-col justify-between hover:border-[#14535E]/60 transition-all cursor-pointer bg-[#0E5B66]"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-right-top group-hover:scale-105 transition-transform duration-700 pointer-events-none"
              style={{ backgroundImage: "url('/editorial/sovereign-teal.jpg')" }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0B3E46]/92 via-[#0B3E46]/65 to-transparent pointer-events-none"
            />

            <div className="relative space-y-2.5 max-w-[78%]">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em]">
                <span className="px-2.5 py-1 rounded-full bg-[#F8C9A3]/20 text-[#F8C9A3] border border-[#F8C9A3]/30 font-semibold">
                  03 · Admin
                </span>
              </div>
              <h3 className="font-serif text-3xl font-semibold text-[#FAF8F4] pt-3">
                Commissioner Console
              </h3>
              <p className="text-sm text-[#E5ECEE] leading-relaxed">
                Inspect ward analytics, Level 1–3 escalation boards,
                deduplication savings, and AI audit logs.
              </p>
            </div>

            <div className="relative pt-8">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FAF8F4] text-xs font-semibold text-[#162A2F] group-hover:gap-3 transition-all">
                Open Admin View
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
};
