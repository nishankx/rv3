import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Layers,
  ShieldAlert,
  UserCog,
} from 'lucide-react';
import { useGrievanceStore } from '../store/useGrievanceStore';
import { DEPARTMENTS, OFFICERS, WARDS } from '../data/seed';
import { evaluateSLA } from '../services/sla';
import { PriorityBadge } from '../components/Badges';

export const AdminDashboardPage: React.FC = () => {
  const { tickets, auditLog, simulatedNow, reassignTicket } = useGrievanceStore();
  const [reassignTicketId, setReassignTicketId] = useState<string>(
    tickets[0]?.id ?? 'tkt-GRV-1042'
  );
  const [reassignOfficerId, setReassignOfficerId] = useState<string>(OFFICERS[0].id);

  const totalRawReports = tickets.reduce((acc, t) => acc + t.reporters.length, 0);
  const dedupPct = Math.round(
    ((totalRawReports - tickets.length) / Math.max(1, totalRawReports)) * 100
  );

  const openTickets = tickets.filter(
    (t) => t.status !== 'Resolved' && t.status !== 'Closed'
  );
  const breachedTickets = openTickets.filter(
    (t) =>
      evaluateSLA({
        priorityBand: t.priority.band,
        slaStartedAt: t.slaStartedAt,
        now: simulatedNow,
        isResolvedOrClosed: false,
      }).isBreached
  );

  const closedCount = tickets.filter((t) => t.status === 'Closed').length;
  const disputedCount = tickets.filter((t) => t.status === 'Disputed').length;
  const satisfactionPct =
    closedCount + disputedCount > 0
      ? Math.round((closedCount / (closedCount + disputedCount)) * 100)
      : 92;

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tickets) {
      const short = t.category.split(' ')[0];
      map.set(short, (map.get(short) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [tickets]);

  const wardData = useMemo(() => {
    return WARDS.map((w) => ({
      name: w.name,
      open: openTickets.filter((t) => t.wardId === w.id).length,
      total: tickets.filter((t) => t.wardId === w.id).length,
    }));
  }, [tickets, openTickets]);

  const deptLeaderboard = useMemo(() => {
    return DEPARTMENTS.map((d) => {
      const deptTickets = tickets.filter((t) => t.departmentId === d.id);
      const resolved = deptTickets.filter(
        (t) => t.status === 'Resolved' || t.status === 'Closed'
      ).length;
      const rate =
        deptTickets.length > 0 ? Math.round((resolved / deptTickets.length) * 100) : 0;
      return {
        ...d,
        total: deptTickets.length,
        resolved,
        rate,
      };
    }).sort((a, b) => b.rate - a.rate);
  }, [tickets]);

  const escL1 = openTickets.filter((t) => t.escalationLevel === 1);
  const escL2 = openTickets.filter((t) => t.escalationLevel === 2);
  const escL3 = openTickets.filter((t) => t.escalationLevel === 3);

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-8">
      {/* Editorial Header with Vivid Sovereign Teal Background */}
      <div className="relative bg-[#0E5B66] rounded-2xl border border-[#E7E2D8] overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-right-top pointer-events-none"
          style={{ backgroundImage: "url('/editorial/sovereign-teal.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#FAF8F4]/96 via-[#FAF8F4]/86 to-transparent pointer-events-none"
        />

        <div className="relative p-6 sm:p-9 max-w-2xl">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#14535E]">
            Municipal Oversight · All Departments
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#162A2F] mt-1">
            Commissioner <span className="italic text-[#14535E]">Console</span>
          </h1>
          <p className="text-sm text-[#455154] mt-2 leading-relaxed">
            City-wide SLA compliance, deduplication workload savings, multi-level
            escalations, and immutable decision audit logs.
          </p>
        </div>
      </div>

      {/* Deduplication Impact Strip */}
      <div className="bg-[#162A2F] text-[#FAF8F4] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-full bg-white/10 text-[#F4EBCD]">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9FB1B6]">
              AI Deduplication Impact
            </div>
            <div className="font-serif text-2xl sm:text-3xl font-medium mt-0.5">
              {totalRawReports} raw reports became {tickets.length} unique issues
            </div>
          </div>
        </div>
        <div className="px-4 py-2 rounded-full bg-[#F4EBCD] text-[#162A2F] font-mono text-xs font-semibold">
          {dedupPct}% dispatch saved
        </div>
      </div>

      {/* Minimal Typographic KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Open Grievances', value: openTickets.length, color: 'text-[#14535E]' },
          { label: 'Breached SLA', value: breachedTickets.length, color: 'text-[#A63232]' },
          { label: 'Mean Resolution', value: '18.4h', color: 'text-[#1D6B52]' },
          { label: 'Citizen Satisfaction', value: `${satisfactionPct}%`, color: 'text-[#5C3473]' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-2xl border border-[#E7E2D8] p-5"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#7D8587]">
              {kpi.label}
            </span>
            <div className={`font-serif text-4xl font-medium mt-1.5 ${kpi.color}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Monotone Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6">
          <h3 className="font-serif text-xl font-semibold text-[#162A2F] mb-4">
            Complaints by Category
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#596366' }} />
                <YAxis tick={{ fontSize: 11, fill: '#596366' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#14535E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6">
          <h3 className="font-serif text-xl font-semibold text-[#162A2F] mb-4">
            Complaints by Ward (Total vs Open)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wardData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#596366' }} />
                <YAxis tick={{ fontSize: 11, fill: '#596366' }} />
                <Tooltip />
                <Bar dataKey="total" fill="#C5BEB0" name="Total" radius={[6, 6, 0, 0]} />
                <Bar dataKey="open" fill="#5C3473" name="Open" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Escalation Kanban */}
      <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-2xl font-semibold text-[#162A2F] flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#A63232]" />
            Escalation Board
          </h3>
          <span className="font-mono text-[11px] text-[#7D8587]">
            Triggered automatically by SLA breaches
          </span>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {[
            { title: 'Level 1 · Senior Engineer', items: escL1, badge: 'bg-[#FDF6EC] text-[#9A5B1D]' },
            { title: 'Level 2 · Dept Head', items: escL2, badge: 'bg-[#FCEFE6] text-[#A84A1C]' },
            { title: 'Level 3 · Commissioner', items: escL3, badge: 'bg-[#FDF1F1] text-[#A63232]' },
          ].map((col) => (
            <div
              key={col.title}
              className="bg-[#FAF8F4] rounded-xl border border-[#E7E2D8] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#162A2F]">
                  {col.title}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full font-mono text-xs font-semibold ${col.badge}`}>
                  {col.items.length}
                </span>
              </div>
              {col.items.length === 0 ? (
                <p className="text-xs text-[#8E9698] py-6 text-center">
                  No tickets at this tier
                </p>
              ) : (
                col.items.map((t) => (
                  <Link
                    key={t.id}
                    to={`/ticket/${t.id}`}
                    className="block bg-white rounded-xl border border-[#E7E2D8] p-3.5 hover:border-[#14535E]/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-mono text-xs font-semibold text-[#14535E]">
                        #{t.code}
                      </span>
                      <PriorityBadge band={t.priority.band} />
                    </div>
                    <div className="font-serif text-base font-semibold text-[#162A2F] line-clamp-1">
                      {t.title}
                    </div>
                    <div className="text-[11px] text-[#596366] mt-1">
                      {t.wardName} · {t.assignedOfficerName}
                    </div>
                  </Link>
                ))
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Department Leaderboard & Manual Reassignment */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E7E2D8] p-6">
          <h3 className="font-serif text-xl font-semibold text-[#162A2F] mb-4">
            Department Performance Leaderboard
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E7E2D8] font-mono text-[10px] uppercase tracking-wider text-[#7D8587]">
                  <th className="py-2.5 font-medium">Department</th>
                  <th className="py-2.5 font-medium">Total</th>
                  <th className="py-2.5 font-medium">Resolved</th>
                  <th className="py-2.5 font-medium">Closure Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {deptLeaderboard.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 font-medium text-[#162A2F]">{d.name}</td>
                    <td className="py-3 font-mono text-[#596366]">{d.total}</td>
                    <td className="py-3 font-mono text-[#596366]">{d.resolved}</td>
                    <td className="py-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EEF7F3] text-[#1D6B52] font-mono text-[11px] font-medium">
                        {d.rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-3.5">
          <h3 className="font-serif text-xl font-semibold text-[#162A2F] flex items-center gap-2">
            <UserCog className="w-4 h-4 text-[#14535E]" />
            Manual Reassignment
          </h3>
          <p className="text-xs text-[#596366]">
            Override automated routing and record the decision in the audit trail.
          </p>
          <select
            value={reassignTicketId}
            onChange={(e) => setReassignTicketId(e.target.value)}
            aria-label="Select ticket to reassign"
            className="w-full rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] px-3.5 py-2.5 text-xs font-medium"
          >
            {openTickets.map((t) => (
              <option key={t.id} value={t.id}>
                #{t.code} — {t.title.slice(0, 38)} ({t.assignedOfficerName})
              </option>
            ))}
          </select>
          <select
            value={reassignOfficerId}
            onChange={(e) => setReassignOfficerId(e.target.value)}
            aria-label="Select target officer"
            className="w-full rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] px-3.5 py-2.5 text-xs font-medium"
          >
            {OFFICERS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} — {o.departmentName}
              </option>
            ))}
          </select>
          <button
            onClick={() => reassignTicket(reassignTicketId, reassignOfficerId)}
            className="w-full py-3 rounded-full bg-[#162A2F] hover:bg-[#14535E] text-white text-xs font-medium cursor-pointer transition-colors"
          >
            Reassign &amp; Log to Audit Trail
          </button>
        </div>
      </div>

      {/* Audit Log */}
      <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6">
        <h3 className="font-serif text-xl font-semibold text-[#162A2F] mb-4">
          Automated Decision &amp; Action Audit Log
        </h3>
        <div className="max-h-72 overflow-y-auto divide-y divide-[#EFEAE0] text-xs">
          {auditLog.slice(0, 25).map((a) => (
            <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-[#EFEAE0] text-[#596366] font-mono text-[10px] font-medium">
                  {a.actor}
                </span>
                <Link
                  to={`/ticket/${a.ticketId}`}
                  className="font-mono font-semibold text-[#14535E] hover:underline"
                >
                  #{a.ticketCode}
                </Link>
                <span className="font-semibold text-[#162A2F]">{a.action}:</span>
                <span className="text-[#596366]">{a.details}</span>
              </div>
              <span className="font-mono text-[10px] text-[#7D8587]">
                {new Date(a.timestamp).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
