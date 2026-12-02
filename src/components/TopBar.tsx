import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Compass,
  Map as MapIcon,
  MessageSquare,
  Play,
  PlusCircle,
  Shield,
  Smartphone,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useGrievanceStore } from '../store/useGrievanceStore';
import { Role } from '../types';
import { OFFICERS } from '../data/seed';

export const TopBar: React.FC = () => {
  const {
    role,
    setRole,
    currentCitizenName,
    currentOfficerId,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    startGuidedDemo,
  } = useGrievanceStore();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [channelTab, setChannelTab] = useState<'app' | 'sms' | 'whatsapp'>('app');
  const location = useLocation();
  const navigate = useNavigate();

  const currentOfficer =
    OFFICERS.find((o) => o.id === currentOfficerId) ?? OFFICERS[0];

  const roleNotifications = notifications.filter((n) => {
    if (n.targetRole === 'all') return true;
    if (n.targetRole !== role) return false;
    if (role === 'officer' && n.targetOfficerId) {
      return n.targetOfficerId === currentOfficerId;
    }
    return true;
  });

  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  const handleRoleSwitch = (newRole: Role) => {
    setRole(newRole);
    if (newRole === 'citizen') navigate('/citizen');
    else if (newRole === 'officer') navigate('/officer');
    else navigate('/admin');
  };

  const navItems =
    role === 'citizen'
      ? [
          { to: '/citizen', label: 'Report', icon: PlusCircle },
          { to: '/citizen/complaints', label: 'My Reports', icon: User },
          { to: '/citizen/map', label: 'City Map', icon: MapIcon },
        ]
      : role === 'officer'
        ? [{ to: '/officer', label: 'Workspace', icon: Wrench }]
        : [{ to: '/admin', label: 'Console', icon: Shield }];

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FAF8F4]/92 backdrop-blur-md border-b border-[#E7E2D8]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Editorial Brand */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-baseline gap-2.5 group">
              <span className="font-serif text-2xl font-semibold tracking-tight text-[#162A2F]">
                NagarSetu
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#14535E] px-1.5 py-0.5 rounded border border-[#14535E]/25 bg-[#14535E]/5">
                AI
              </span>
            </Link>

            {/* Minimal Role Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all ${
                      active
                        ? 'bg-[#162A2F] text-[#FAF8F4]'
                        : 'text-[#596366] hover:text-[#162A2F] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              onClick={() => {
                startGuidedDemo();
                navigate('/citizen');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#5C3473]/10 text-[#5C3473] border border-[#5C3473]/25 hover:bg-[#5C3473] hover:text-white transition-all cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              Guided Tour
            </button>

            {/* Minimalist Monotone Role Switcher */}
            <div className="flex items-center bg-[#EFEAE0] p-0.5 rounded-full border border-[#E2DDD2]">
              {(
                [
                  { id: 'citizen', label: 'Citizen', sub: currentCitizenName.split(' ')[0] },
                  { id: 'officer', label: 'Officer', sub: currentOfficer.name.split(' ')[0] },
                  { id: 'admin', label: 'Admin', sub: 'Commissioner' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  onClick={() => handleRoleSwitch(r.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    role === r.id
                      ? 'bg-white text-[#162A2F] shadow-xs'
                      : 'text-[#677073] hover:text-[#162A2F]'
                  }`}
                  title={`Switch to ${r.label} (${r.sub})`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {/* Notification Bell */}
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open notifications"
              className="relative p-2 rounded-full border border-[#E2DDD2] bg-white hover:bg-[#F2EDE4] text-[#162A2F] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#A63232] text-white font-mono text-[10px] font-semibold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile sub-nav */}
        <div className="md:hidden border-t border-[#E7E2D8] px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                  active ? 'bg-[#162A2F] text-white' : 'text-[#596366] bg-[#EFEAE0]/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            );
          })}
          <button
            onClick={() => {
              startGuidedDemo();
              navigate('/citizen');
            }}
            className="ml-auto inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-[#5C3473] text-white whitespace-nowrap"
          >
            <Compass className="w-3 h-3" />
            Tour
          </button>
        </div>
      </header>

      {/* Notification + SMS/WhatsApp Preview Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#162A2F]/30 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#FAF8F4] h-full shadow-2xl border-l border-[#E7E2D8] flex flex-col">
            <div className="p-5 border-b border-[#E7E2D8] bg-white flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#162A2F]">
                  Dispatches &amp; Alerts
                </h3>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#677073] mt-0.5">
                  {role} ·{' '}
                  {role === 'citizen'
                    ? currentCitizenName
                    : role === 'officer'
                      ? currentOfficer.name
                      : 'Commissioner'}
                </p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                aria-label="Close notifications"
                className="p-2 rounded-full hover:bg-[#EFEAE0] text-[#596366] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-[#E7E2D8] flex items-center justify-between gap-2 bg-[#F4F0E8]">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'app', label: 'In-App', icon: Bell },
                    { id: 'sms', label: 'SMS', icon: Smartphone },
                    { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setChannelTab(t.id)}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                        channelTab === t.id
                          ? 'bg-[#14535E] text-white'
                          : 'text-[#596366] hover:bg-white'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#14535E] hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Clear unread
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {roleNotifications.length === 0 ? (
                <div className="text-center py-16 text-sm text-[#677073]">
                  Quiet right now — no dispatches for this role.
                </div>
              ) : (
                roleNotifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => {
                      markNotificationRead(n.id);
                      setDrawerOpen(false);
                      navigate(`/ticket/${n.ticketId}`);
                    }}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      n.read
                        ? 'bg-white border-[#E7E2D8]'
                        : 'bg-white border-[#14535E]/40 ring-1 ring-[#14535E]/15'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-mono text-[11px] font-semibold text-[#14535E]">
                        #{n.ticketCode}
                      </span>
                      <span className="font-mono text-[10px] text-[#7D8587]">
                        {new Date(n.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    {channelTab === 'app' && (
                      <>
                        <p className="text-sm font-semibold text-[#162A2F]">
                          {n.title}
                        </p>
                        <p className="text-xs text-[#596366] mt-1 leading-relaxed">
                          {n.message}
                        </p>
                      </>
                    )}

                    {channelTab === 'sms' && (
                      <div className="mt-1 p-3 rounded-xl bg-[#162A2F] text-[#F4EBCD] font-mono text-xs leading-relaxed">
                        {n.smsPreview}
                      </div>
                    )}

                    {channelTab === 'whatsapp' && (
                      <div className="mt-1 p-3 rounded-xl bg-[#EEF7F3] border border-[#1D6B52]/20 text-[#162A2F] text-xs whitespace-pre-line leading-relaxed">
                        {n.whatsappPreview}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
