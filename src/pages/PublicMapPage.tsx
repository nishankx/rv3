import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ThumbsUp } from 'lucide-react';
import { useGrievanceStore } from '../store/useGrievanceStore';
import { LANDMARKS } from '../data/seed';
import { Category } from '../types';
import { LeafletMap } from '../components/LeafletMap';
import { PriorityBadge, StatusChip } from '../components/Badges';

const CATEGORIES: Array<Category | 'All'> = [
  'All',
  'Pothole & Road Damage',
  'Garbage & Waste',
  'Streetlight Failure',
  'Water Leakage',
  'Drainage & Flooding',
  'Fallen Tree / Obstruction',
  'Sewage Overflow',
  'Public Safety Hazard',
];

export const PublicMapPage: React.FC = () => {
  const { tickets, currentCitizenName, mergeIntoTicket } = useGrievanceStore();
  const [selectedCat, setSelectedCat] = useState<Category | 'All'>('All');
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const filtered = tickets.filter((t) =>
    selectedCat === 'All' ? true : t.category === selectedCat
  );

  const handleMeToo = (ticketId: string) => {
    const merged = mergeIntoTicket(ticketId, {
      name: currentCitizenName,
      phone: '+91 98450 99887',
      comment: "Me too — I'm also affected by this issue.",
      notifySms: true,
      notifyWhatsapp: true,
    });
    if (merged) {
      setToast(
        `Added your report to #${merged.code} (${merged.reporters.length} citizens affected).`
      );
      setTimeout(() => setToast(null), 4000);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-6">
      <div className="pb-5 border-b border-[#E7E2D8]">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#14535E]">
          Open Spatial Ledger · Bengaluru
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#162A2F] mt-1">
          Public Grievance <span className="italic text-[#14535E]">Map</span>
        </h1>
        <p className="text-sm text-[#596366] mt-1">
          Click any marker to inspect or tap &quot;Me too&quot; to merge your voice into
          an existing ticket.
        </p>
      </div>

      {toast && (
        <div className="bg-[#EEF7F3] border border-[#1D6B52]/25 text-[#1D6B52] px-4 py-3 rounded-xl text-sm font-medium">
          {toast}
        </div>
      )}

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setSelectedCat(c)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer ${
              selectedCat === c
                ? 'bg-[#162A2F] text-[#FAF8F4] border-[#162A2F]'
                : 'bg-white text-[#596366] border-[#E7E2D8] hover:border-[#14535E]/40'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="bg-white p-2.5 rounded-2xl border border-[#E7E2D8]">
        <LeafletMap
          heightClass="h-[460px]"
          tickets={filtered}
          landmarks={LANDMARKS}
          onSelectTicket={(id) => navigate(`/ticket/${id}`)}
          onMeTooTicket={handleMeToo}
        />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
        {filtered.slice(0, 6).map((t) => (
          <div
            key={t.id}
            className="bg-white rounded-2xl border border-[#E7E2D8] p-5 flex flex-col justify-between gap-4 hover:border-[#14535E]/40 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-xs font-semibold text-[#14535E]">
                  #{t.code}
                </span>
                <PriorityBadge band={t.priority.band} score={t.priority.total} />
              </div>
              <h3
                onClick={() => navigate(`/ticket/${t.id}`)}
                className="font-serif text-lg font-semibold text-[#162A2F] hover:text-[#14535E] cursor-pointer leading-snug"
              >
                {t.title}
              </h3>
              <p className="text-xs text-[#596366] mt-1.5">{t.address}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#EFEAE0]">
              <StatusChip status={t.status} />
              {t.status !== 'Closed' && (
                <button
                  onClick={() => handleMeToo(t.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDF4F5] hover:bg-[#DCEAEB] text-[#14535E] text-xs font-medium cursor-pointer"
                >
                  <ThumbsUp className="w-3 h-3" />
                  Me too ({t.reporters.length})
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
