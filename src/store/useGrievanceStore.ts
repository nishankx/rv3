import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AIClassificationResult,
  AIVerificationResult,
  AppNotification,
  AuditLogEntry,
  Category,
  Role,
  Severity,
  Ticket,
  TicketStatus,
} from '../types';
import {
  createSeedData,
  DEPARTMENTS,
  LANDMARKS,
  OFFICERS,
  WARDS,
} from '../data/seed';
import { autoAssignOfficer, findNearestWard } from '../services/assignment';
import { computePriorityScore } from '../services/priority';
import { ESCALATION_LABELS, evaluateSLA, SLA_HOURS_BY_PRIORITY } from '../services/sla';
import { verifyResolutionImage } from '../services/ai';

export interface NewComplaintPayload {
  title: string;
  description: string;
  category: Category;
  severity: Severity;
  lat: number;
  lng: number;
  address: string;
  beforePhotoUrl?: string;
  beforePhotoName?: string;
  voiceAudioUrl?: string;
  voiceTranscript?: string;
  aiClassification: AIClassificationResult;
  citizenName: string;
  citizenPhone: string;
  notifySms: boolean;
  notifyWhatsapp: boolean;
}

interface GrievanceState {
  role: Role;
  currentCitizenName: string;
  currentOfficerId: string;
  simulatedNow: number;
  tickets: Ticket[];
  notifications: AppNotification[];
  auditLog: AuditLogEntry[];
  guidedDemo: {
    active: boolean;
    step: number;
  };

  setRole: (role: Role) => void;
  setCurrentOfficerId: (officerId: string) => void;
  submitNewTicket: (payload: NewComplaintPayload) => Ticket;
  mergeIntoTicket: (
    ticketId: string,
    reporter: {
      name: string;
      phone: string;
      comment: string;
      photoUrl?: string;
      voiceTranscript?: string;
      notifySms: boolean;
      notifyWhatsapp: boolean;
    }
  ) => Ticket | null;
  reassignTicket: (ticketId: string, officerId: string) => void;
  updateTicketStatus: (params: {
    ticketId: string;
    status: TicketStatus;
    remarks?: string;
    afterPhotoUrl?: string;
    afterPhotoName?: string;
  }) => { verification?: AIVerificationResult } | null;
  confirmResolution: (ticketId: string) => void;
  disputeResolution: (ticketId: string, reason: string, photoUrl?: string) => void;
  advanceTime: (hours: number) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  startGuidedDemo: () => void;
  setGuidedDemoStep: (step: number) => void;
  stopGuidedDemo: () => void;
  resetDemoData: () => void;
}

function buildInitialState() {
  const now = Date.now();
  const { tickets, auditLog } = createSeedData(now);
  const initialNotifications: AppNotification[] = [
    {
      id: 'notif-seed-1',
      targetRole: 'officer',
      targetOfficerId: 'off-ravi',
      ticketId: 'tkt-GRV-1042',
      ticketCode: 'GRV-1042',
      title: 'SLA Warning (79% elapsed): GRV-1042',
      message: 'Deep pothole near Government Primary School has 24 citizen reports and ~5h left in SLA.',
      smsPreview: '[NagarSetu BBMP] URGENT: Ticket #GRV-1042 (Ward 12) is at 79% of 24h SLA. 24 citizens affected.',
      whatsappPreview: '🚨 *SLA Alert — #GRV-1042*\nCategory: Pothole & Road Damage\nLocation: 100ft Rd, Govt School\nReporters: 24\nRemaining: ~5h',
      createdAt: now - 30 * 60 * 1000,
      read: false,
      variant: 'warning',
    },
    {
      id: 'notif-seed-2',
      targetRole: 'admin',
      ticketId: 'tkt-GRV-1040',
      ticketCode: 'GRV-1040',
      title: 'Level 3 Escalation: GRV-1040',
      message: 'Streetlight outage near Jayadeva flyover breached 24h SLA and escalated to Commissioner.',
      smsPreview: '[NagarSetu] ESCALATION L3: #GRV-1040 breached SLA. Assigned to Commissioner review.',
      whatsappPreview: '⚠️ *Level 3 Escalation*\nTicket: #GRV-1040\nWard: Jayanagar (153)\nStatus: Overdue P1 Critical',
      createdAt: now - 45 * 60 * 1000,
      read: false,
      variant: 'danger',
    },
    {
      id: 'notif-seed-3',
      targetRole: 'citizen',
      ticketId: 'tkt-GRV-1034',
      ticketCode: 'GRV-1034',
      title: 'Resolution Ready for Confirmation: GRV-1034',
      message: 'Your complaint near Indiranagar Metro Station was marked resolved. Please confirm or dispute.',
      smsPreview: '[NagarSetu] Ticket #GRV-1034 marked Resolved by Ravi Kumar. Reply YES to confirm or open app to dispute.',
      whatsappPreview: '✅ *Issue Resolved — #GRV-1034*\nBroken asphalt near Indiranagar Metro has been repaired.\nAI Verification: 94% Resolved.\nTap to Confirm or Dispute.',
      createdAt: now - 2 * 60 * 60 * 1000,
      read: false,
      variant: 'success',
    },
  ];

  return {
    role: 'citizen' as Role,
    currentCitizenName: 'Priya Sharma',
    currentOfficerId: 'off-ravi',
    simulatedNow: now,
    tickets,
    notifications: initialNotifications,
    auditLog,
    guidedDemo: { active: false, step: 0 },
  };
}

export const useGrievanceStore = create<GrievanceState>()(
  persist(
    (set, get) => ({
      ...buildInitialState(),

      setRole: (role) => set({ role }),
      setCurrentOfficerId: (officerId) => set({ currentOfficerId: officerId }),

      submitNewTicket: (payload) => {
        const state = get();
        const now = state.simulatedNow;
        const nextNum = 1043 + state.tickets.filter((t) => Number(t.code.replace('GRV-', '')) >= 1043).length;
        const code = `GRV-${nextNum}`;
        const id = `tkt-${code}-${now}`;

        const ward = findNearestWard(payload.lat, payload.lng, WARDS);
        const { department, officer } = autoAssignOfficer({
          category: payload.category,
          wardId: ward.id,
          departments: DEPARTMENTS,
          officers: OFFICERS,
        });

        const priority = computePriorityScore({
          severity: payload.severity,
          reporterCount: 1,
          lat: payload.lat,
          lng: payload.lng,
          description: payload.description,
          createdAt: now,
          now,
          previousComplaintsAtLocation: 0,
          landmarks: LANDMARKS,
        });

        const slaHours = SLA_HOURS_BY_PRIORITY[priority.band];

        const ticket: Ticket = {
          id,
          code,
          title: payload.title,
          description: payload.description,
          category: payload.category,
          severity: payload.severity,
          departmentId: department.id,
          departmentName: department.name,
          wardId: ward.id,
          wardName: ward.name,
          lat: payload.lat,
          lng: payload.lng,
          address: payload.address,
          status: 'Assigned',
          createdAt: now,
          updatedAt: now,
          assignedOfficerId: officer.id,
          assignedOfficerName: officer.name,
          assignedAt: now,
          beforePhotoUrl: payload.beforePhotoUrl,
          beforePhotoName: payload.beforePhotoName,
          voiceAudioUrl: payload.voiceAudioUrl,
          voiceTranscript: payload.voiceTranscript,
          aiClassification: payload.aiClassification,
          priority,
          reporters: [
            {
              id: `rep-${code}-0`,
              name: payload.citizenName,
              phone: payload.citizenPhone,
              avatarColor: '#2563eb',
              reportedAt: now,
              comment: payload.description,
              photoUrl: payload.beforePhotoUrl,
              voiceTranscript: payload.voiceTranscript,
              notifySms: payload.notifySms,
              notifyWhatsapp: payload.notifyWhatsapp,
            },
          ],
          timeline: [
            {
              id: `tl-${code}-1`,
              timestamp: now,
              type: 'created',
              actor: 'Citizen',
              actorName: payload.citizenName,
              title: 'Complaint Submitted',
              description: `Reported at ${payload.address}.`,
            },
            {
              id: `tl-${code}-2`,
              timestamp: now + 1000,
              type: 'classified',
              actor: 'AI',
              actorName: 'NagarSetu AI Engine',
              title: `Classified as ${payload.category} (${payload.severity})`,
              description: `Confidence ${payload.aiClassification.confidence}%. Routed to ${department.name}.`,
            },
            {
              id: `tl-${code}-3`,
              timestamp: now + 2000,
              type: 'assigned',
              actor: 'System',
              actorName: 'Auto-Assignment Engine',
              title: `Assigned to ${officer.name}`,
              description: `${department.name}, Ward ${ward.number} (${ward.name}). SLA: ${slaHours}h (${priority.band}).`,
            },
          ],
          slaHours,
          slaStartedAt: now,
          reminded50: false,
          reminded80: false,
          escalationLevel: 0,
          previousComplaintsAtLocation: 0,
        };

        const citizenNotif: AppNotification = {
          id: `notif-${now}-c`,
          targetRole: 'citizen',
          ticketId: id,
          ticketCode: code,
          title: `Complaint Received & Assigned: ${code}`,
          message: `Your ${payload.category} report was assigned to ${officer.name} (${department.name}, Ward ${ward.number}).`,
          smsPreview: `[NagarSetu] Ticket #${code} received. Assigned to ${officer.name} (${department.shortName}). SLA: ${slaHours}h.`,
          whatsappPreview: `📋 *Ticket #${code} Created*\nCategory: ${payload.category}\nPriority: ${priority.band} (${priority.total}/100)\nOfficer: ${officer.name}\nSLA: ${slaHours}h`,
          createdAt: now,
          read: false,
          variant: 'info',
        };

        const officerNotif: AppNotification = {
          id: `notif-${now}-o`,
          targetRole: 'officer',
          targetOfficerId: officer.id,
          ticketId: id,
          ticketCode: code,
          title: `New ${priority.band} Ticket Assigned: ${code}`,
          message: `${payload.title} in ${ward.name} (Ward ${ward.number}).`,
          smsPreview: `[NagarSetu] New ${priority.band} task #${code} in Ward ${ward.number}: ${payload.title}`,
          whatsappPreview: `🆕 *New Assignment #${code}*\nPriority: ${priority.band} (${priority.total}/100)\nLocation: ${payload.address}`,
          createdAt: now,
          read: false,
          variant: priority.band === 'P1' ? 'danger' : 'info',
        };

        const auditEntry: AuditLogEntry = {
          id: `aud-${now}`,
          timestamp: now,
          ticketId: id,
          ticketCode: code,
          actor: 'AI',
          actorName: 'NagarSetu AI Engine',
          action: 'Auto-Classify, Prioritise & Assign',
          details: `${payload.category} -> ${officer.name} (${priority.band}, score ${priority.total})`,
        };

        set({
          tickets: [ticket, ...state.tickets],
          notifications: [citizenNotif, officerNotif, ...state.notifications],
          auditLog: [auditEntry, ...state.auditLog],
        });

        return ticket;
      },

      mergeIntoTicket: (ticketId, reporterInput) => {
        const state = get();
        const now = state.simulatedNow;
        const target = state.tickets.find((t) => t.id === ticketId);
        if (!target) return null;

        const newReporter = {
          id: `rep-${target.code}-${target.reporters.length}-${now}`,
          name: reporterInput.name,
          phone: reporterInput.phone,
          avatarColor: '#0891b2',
          reportedAt: now,
          comment: reporterInput.comment,
          photoUrl: reporterInput.photoUrl,
          voiceTranscript: reporterInput.voiceTranscript,
          notifySms: reporterInput.notifySms,
          notifyWhatsapp: reporterInput.notifyWhatsapp,
        };

        const updatedReporters = [...target.reporters, newReporter];
        const updatedPriority = computePriorityScore({
          severity: target.severity,
          reporterCount: updatedReporters.length,
          lat: target.lat,
          lng: target.lng,
          description: target.description,
          createdAt: target.createdAt,
          now,
          previousComplaintsAtLocation: target.previousComplaintsAtLocation,
          landmarks: LANDMARKS,
        });

        const updatedTicket: Ticket = {
          ...target,
          reporters: updatedReporters,
          priority: updatedPriority,
          slaHours: SLA_HOURS_BY_PRIORITY[updatedPriority.band],
          updatedAt: now,
          timeline: [
            ...target.timeline,
            {
              id: `tl-${target.code}-merge-${now}`,
              timestamp: now,
              type: 'merged',
              actor: 'AI',
              actorName: 'Duplicate Detector',
              title: `Merged report from ${reporterInput.name}`,
              description: `Total affected citizens increased to ${updatedReporters.length}. Priority score updated to ${updatedPriority.total}/100 (${updatedPriority.band}).`,
            },
          ],
        };

        const mergeNotif: AppNotification = {
          id: `notif-merge-${now}`,
          targetRole: 'citizen',
          ticketId: target.id,
          ticketCode: target.code,
          title: `Report Merged into ${target.code}`,
          message: `Your report was linked with ${updatedReporters.length - 1} other citizens. You will receive live updates.`,
          smsPreview: `[NagarSetu] Your report was merged into #${target.code} (${updatedReporters.length} citizens). Assigned to ${target.assignedOfficerName}.`,
          whatsappPreview: `🔗 *Merged into #${target.code}*\n${updatedReporters.length} citizens have reported this issue.\nPriority: ${updatedPriority.band} (${updatedPriority.total}/100)`,
          createdAt: now,
          read: false,
          variant: 'info',
        };

        const auditEntry: AuditLogEntry = {
          id: `aud-merge-${now}`,
          timestamp: now,
          ticketId: target.id,
          ticketCode: target.code,
          actor: 'AI',
          actorName: 'Duplicate Detector',
          action: 'Duplicate Merge & Reprioritise',
          details: `Merged ${reporterInput.name} (#${updatedReporters.length}). Score -> ${updatedPriority.total} (${updatedPriority.band})`,
        };

        set({
          tickets: state.tickets.map((t) => (t.id === ticketId ? updatedTicket : t)),
          notifications: [mergeNotif, ...state.notifications],
          auditLog: [auditEntry, ...state.auditLog],
        });

        return updatedTicket;
      },

      reassignTicket: (ticketId, officerId) => {
        const state = get();
        const now = state.simulatedNow;
        const officer = OFFICERS.find((o) => o.id === officerId);
        const ticket = state.tickets.find((t) => t.id === ticketId);
        if (!officer || !ticket) return;

        const updated: Ticket = {
          ...ticket,
          assignedOfficerId: officer.id,
          assignedOfficerName: officer.name,
          departmentId: officer.departmentId,
          departmentName: officer.departmentName,
          assignedAt: now,
          updatedAt: now,
          timeline: [
            ...ticket.timeline,
            {
              id: `tl-${ticket.code}-re-${now}`,
              timestamp: now,
              type: 'reassigned',
              actor: 'Admin',
              actorName: 'Municipal Commissioner',
              title: `Reassigned to ${officer.name}`,
              description: `Manual override to ${officer.departmentName}.`,
            },
          ],
        };

        const auditEntry: AuditLogEntry = {
          id: `aud-re-${now}`,
          timestamp: now,
          ticketId: ticket.id,
          ticketCode: ticket.code,
          actor: 'Admin',
          actorName: 'Commissioner',
          action: 'Manual Reassignment',
          details: `Reassigned ${ticket.code} from ${ticket.assignedOfficerName} to ${officer.name}`,
        };

        const notif: AppNotification = {
          id: `notif-re-${now}`,
          targetRole: 'officer',
          targetOfficerId: officer.id,
          ticketId: ticket.id,
          ticketCode: ticket.code,
          title: `Ticket Reassigned to You: ${ticket.code}`,
          message: `Admin assigned ${ticket.title} to you.`,
          smsPreview: `[NagarSetu] Admin reassigned #${ticket.code} to you.`,
          whatsappPreview: `🔄 *Reassigned #${ticket.code}*\n${ticket.title}\nWard: ${ticket.wardName}`,
          createdAt: now,
          read: false,
          variant: 'info',
        };

        set({
          tickets: state.tickets.map((t) => (t.id === ticketId ? updated : t)),
          auditLog: [auditEntry, ...state.auditLog],
          notifications: [notif, ...state.notifications],
        });
      },

      updateTicketStatus: ({ ticketId, status, remarks, afterPhotoUrl, afterPhotoName }) => {
        const state = get();
        const now = state.simulatedNow;
        const ticket = state.tickets.find((t) => t.id === ticketId);
        if (!ticket) return null;

        let verification: AIVerificationResult | undefined;
        let finalStatus = status;
        const newTimeline = [...ticket.timeline];
        const newAudit = [...state.auditLog];
        const newNotifs = [...state.notifications];

        if (status === 'Resolved') {
          verification = verifyResolutionImage({
            beforePhotoName: ticket.beforePhotoName,
            afterPhotoName: afterPhotoName ?? 'after_upload.jpg',
            category: ticket.category,
          });
          verification.checkedAt = now;

          if (verification.status === 'still_visible') {
            // AI Verification failed -> keep open / reopen as In Progress
            finalStatus = 'In Progress';
            newTimeline.push({
              id: `tl-${ticket.code}-vfail-${now}`,
              timestamp: now,
              type: 'verified',
              actor: 'AI',
              actorName: 'Visual Verification AI',
              title: `AI Verification Failed: ${verification.label}`,
              description: `${verification.explanation} (Confidence ${verification.confidence}%).`,
            });
            newAudit.unshift({
              id: `aud-vfail-${now}`,
              timestamp: now,
              ticketId: ticket.id,
              ticketCode: ticket.code,
              actor: 'AI',
              actorName: 'Visual Verification AI',
              action: 'Resolution Rejected',
              details: `${ticket.code} after-photo failed verification (${verification.confidence}%).`,
            });
            newNotifs.unshift({
              id: `notif-vfail-${now}`,
              targetRole: 'officer',
              targetOfficerId: ticket.assignedOfficerId,
              ticketId: ticket.id,
              ticketCode: ticket.code,
              title: `AI Verification Failed: ${ticket.code}`,
              message: verification.explanation,
              smsPreview: `[NagarSetu] AI rejected closure of #${ticket.code}: Issue still visible.`,
              whatsappPreview: `❌ *AI Verification Failed — #${ticket.code}*\n${verification.explanation}`,
              createdAt: now,
              read: false,
              variant: 'danger',
            });
          } else {
            newTimeline.push({
              id: `tl-${ticket.code}-res-${now}`,
              timestamp: now,
              type: 'resolved',
              actor: 'Officer',
              actorName: ticket.assignedOfficerName,
              title: 'Marked Resolved with Proof',
              description: remarks || 'Field work completed and after-photo uploaded.',
            });
            newTimeline.push({
              id: `tl-${ticket.code}-vpass-${now + 1000}`,
              timestamp: now + 1000,
              type: 'verified',
              actor: 'AI',
              actorName: 'Visual Verification AI',
              title: `AI Verification: ${verification.label} (${verification.confidence}%)`,
              description: verification.explanation,
            });
            newAudit.unshift({
              id: `aud-vpass-${now}`,
              timestamp: now,
              ticketId: ticket.id,
              ticketCode: ticket.code,
              actor: 'AI',
              actorName: 'Visual Verification AI',
              action: 'Resolution Verified',
              details: `${ticket.code}: ${verification.label} (${verification.confidence}%).`,
            });
            newNotifs.unshift({
              id: `notif-res-${now}`,
              targetRole: 'citizen',
              ticketId: ticket.id,
              ticketCode: ticket.code,
              title: `Your complaint ${ticket.code} was marked resolved. Please confirm.`,
              message: `${ticket.assignedOfficerName} uploaded proof. AI confidence: ${verification.confidence}%. Confirm or dispute within 72h.`,
              smsPreview: `[NagarSetu] #${ticket.code} marked Resolved. Confirm or dispute in app within 72h.`,
              whatsappPreview: `✅ *Resolved — #${ticket.code}*\nAI Verification: ${verification.label} (${verification.confidence}%).\nPlease tap Confirm or Dispute.`,
              createdAt: now,
              read: false,
              variant: 'success',
            });
          }
        } else {
          newTimeline.push({
            id: `tl-${ticket.code}-st-${now}`,
            timestamp: now,
            type: 'status_changed',
            actor: 'Officer',
            actorName: ticket.assignedOfficerName,
            title: `Status updated to ${status}`,
            description: remarks || `Officer updated ticket status to ${status}.`,
          });
        }

        const updatedTicket: Ticket = {
          ...ticket,
          status: finalStatus,
          officerRemarks: remarks ?? ticket.officerRemarks,
          afterPhotoUrl: afterPhotoUrl ?? ticket.afterPhotoUrl,
          afterPhotoName: afterPhotoName ?? ticket.afterPhotoName,
          updatedAt: now,
          resolvedAt: finalStatus === 'Resolved' ? now : ticket.resolvedAt,
          verification: verification ?? ticket.verification,
          citizenConfirmation:
            finalStatus === 'Resolved' ? 'pending' : ticket.citizenConfirmation,
          timeline: newTimeline,
        };

        set({
          tickets: state.tickets.map((t) => (t.id === ticketId ? updatedTicket : t)),
          auditLog: newAudit,
          notifications: newNotifs,
        });

        return { verification };
      },

      confirmResolution: (ticketId) => {
        const state = get();
        const now = state.simulatedNow;
        const ticket = state.tickets.find((t) => t.id === ticketId);
        if (!ticket) return;

        const updated: Ticket = {
          ...ticket,
          status: 'Closed',
          citizenConfirmation: 'confirmed',
          closedAt: now,
          updatedAt: now,
          timeline: [
            ...ticket.timeline,
            {
              id: `tl-${ticket.code}-cls-${now}`,
              timestamp: now,
              type: 'closed',
              actor: 'Citizen',
              actorName: state.currentCitizenName,
              title: 'Citizen Confirmed Resolution',
              description: 'Citizen verified the fix and closed the grievance.',
            },
          ],
        };

        set({
          tickets: state.tickets.map((t) => (t.id === ticketId ? updated : t)),
          auditLog: [
            {
              id: `aud-cls-${now}`,
              timestamp: now,
              ticketId: ticket.id,
              ticketCode: ticket.code,
              actor: 'Citizen',
              actorName: state.currentCitizenName,
              action: 'Confirmed Closure',
              details: `Ticket ${ticket.code} closed after citizen confirmation.`,
            },
            ...state.auditLog,
          ],
        });
      },

      disputeResolution: (ticketId, reason, photoUrl) => {
        const state = get();
        const now = state.simulatedNow;
        const ticket = state.tickets.find((t) => t.id === ticketId);
        if (!ticket) return;

        const raisedSeverity: Severity =
          ticket.severity === 'Low'
            ? 'Medium'
            : ticket.severity === 'Medium'
              ? 'High'
              : 'Critical';

        const updatedPriority = computePriorityScore({
          severity: raisedSeverity,
          reporterCount: ticket.reporters.length,
          lat: ticket.lat,
          lng: ticket.lng,
          description: `${ticket.description} ${reason}`,
          createdAt: ticket.createdAt,
          now,
          previousComplaintsAtLocation: ticket.previousComplaintsAtLocation + 1,
          landmarks: LANDMARKS,
        });

        const updated: Ticket = {
          ...ticket,
          status: 'Disputed',
          severity: raisedSeverity,
          priority: updatedPriority,
          citizenConfirmation: 'disputed',
          disputeReason: reason,
          beforePhotoUrl: photoUrl ?? ticket.beforePhotoUrl,
          escalationLevel: Math.max(1, ticket.escalationLevel) as 1 | 2 | 3,
          updatedAt: now,
          timeline: [
            ...ticket.timeline,
            {
              id: `tl-${ticket.code}-disp-${now}`,
              timestamp: now,
              type: 'disputed',
              actor: 'Citizen',
              actorName: state.currentCitizenName,
              title: 'Citizen Disputed Closure — Ticket Reopened',
              description: `Reason: "${reason}". Priority raised to ${updatedPriority.band} (${updatedPriority.total}/100) and supervisor notified.`,
            },
          ],
        };

        const notifOfficer: AppNotification = {
          id: `notif-disp-o-${now}`,
          targetRole: 'officer',
          targetOfficerId: ticket.assignedOfficerId,
          ticketId: ticket.id,
          ticketCode: ticket.code,
          title: `Resolution Disputed: ${ticket.code}`,
          message: `Citizen disputed closure: "${reason}". Ticket reopened with ${updatedPriority.band} priority.`,
          smsPreview: `[NagarSetu] DISPUTE: #${ticket.code} reopened by citizen. Supervisor notified.`,
          whatsappPreview: `⚠️ *Disputed & Reopened — #${ticket.code}*\nReason: ${reason}\nNew Priority: ${updatedPriority.band} (${updatedPriority.total}/100)`,
          createdAt: now,
          read: false,
          variant: 'danger',
        };

        const notifAdmin: AppNotification = {
          id: `notif-disp-a-${now}`,
          targetRole: 'admin',
          ticketId: ticket.id,
          ticketCode: ticket.code,
          title: `Supervisor Alert: ${ticket.code} Disputed`,
          message: `Citizen disputed resolution by ${ticket.assignedOfficerName}: "${reason}".`,
          smsPreview: `[NagarSetu] Supervisor Alert: #${ticket.code} disputed by citizen.`,
          whatsappPreview: `🚨 *Supervisor Escalation — #${ticket.code}*\nOfficer: ${ticket.assignedOfficerName}\nDispute: ${reason}`,
          createdAt: now,
          read: false,
          variant: 'danger',
        };

        set({
          tickets: state.tickets.map((t) => (t.id === ticketId ? updated : t)),
          notifications: [notifOfficer, notifAdmin, ...state.notifications],
          auditLog: [
            {
              id: `aud-disp-${now}`,
              timestamp: now,
              ticketId: ticket.id,
              ticketCode: ticket.code,
              actor: 'Citizen',
              actorName: state.currentCitizenName,
              action: 'Disputed Resolution',
              details: `Reopened ${ticket.code} (${updatedPriority.band}). Supervisor notified.`,
            },
            ...state.auditLog,
          ],
        });
      },

      advanceTime: (hours) => {
        const state = get();
        const newNow = state.simulatedNow + hours * 60 * 60 * 1000;
        const newNotifs: AppNotification[] = [];
        const newAudit: AuditLogEntry[] = [];

        const updatedTickets = state.tickets.map((ticket) => {
          // Auto-close Resolved tickets if citizen hasn't responded in 72 simulated hours
          if (
            ticket.status === 'Resolved' &&
            ticket.citizenConfirmation === 'pending' &&
            ticket.resolvedAt &&
            newNow - ticket.resolvedAt >= 72 * 60 * 60 * 1000
          ) {
            newAudit.push({
              id: `aud-autoclose-${ticket.code}-${newNow}`,
              timestamp: newNow,
              ticketId: ticket.id,
              ticketCode: ticket.code,
              actor: 'System',
              actorName: 'Auto-Closure Engine',
              action: 'Auto-Closed (72h No Dispute)',
              details: `Ticket ${ticket.code} auto-closed after 72h citizen confirmation window.`,
            });
            return {
              ...ticket,
              status: 'Closed' as TicketStatus,
              citizenConfirmation: 'confirmed' as const,
              closedAt: newNow,
              updatedAt: newNow,
              timeline: [
                ...ticket.timeline,
                {
                  id: `tl-${ticket.code}-ac-${newNow}`,
                  timestamp: newNow,
                  type: 'closed' as const,
                  actor: 'System' as const,
                  actorName: 'Auto-Closure Engine',
                  title: 'Auto-Closed after 72h',
                  description: 'No citizen dispute received within 72 hours of AI-verified resolution.',
                },
              ],
            };
          }

          if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
            return ticket;
          }

          // Recalculate priority with new simulated time (age factor increases!)
          const updatedPriority = computePriorityScore({
            severity: ticket.severity,
            reporterCount: ticket.reporters.length,
            lat: ticket.lat,
            lng: ticket.lng,
            description: ticket.description,
            createdAt: ticket.createdAt,
            now: newNow,
            previousComplaintsAtLocation: ticket.previousComplaintsAtLocation,
            landmarks: LANDMARKS,
          });

          const sla = evaluateSLA({
            priorityBand: updatedPriority.band,
            slaStartedAt: ticket.slaStartedAt,
            now: newNow,
            isResolvedOrClosed: false,
          });

          let reminded50 = ticket.reminded50;
          let reminded80 = ticket.reminded80;
          let escalationLevel = ticket.escalationLevel;
          let escalatedAt = ticket.escalatedAt;
          const timeline = [...ticket.timeline];

          if (sla.shouldRemind50 && !reminded50) {
            reminded50 = true;
            timeline.push({
              id: `tl-${ticket.code}-r50-${newNow}`,
              timestamp: newNow,
              type: 'reminded',
              actor: 'System',
              actorName: 'SLA Monitor',
              title: '50% SLA Reminder Sent',
              description: `50% of ${sla.slaHours}h SLA elapsed. Reminder sent to ${ticket.assignedOfficerName}.`,
            });
            newNotifs.push({
              id: `notif-r50-${ticket.code}-${newNow}`,
              targetRole: 'officer',
              targetOfficerId: ticket.assignedOfficerId,
              ticketId: ticket.id,
              ticketCode: ticket.code,
              title: `50% SLA Reminder: ${ticket.code}`,
              message: `${ticket.title} has reached 50% of its ${sla.slaHours}h SLA.`,
              smsPreview: `[NagarSetu] Reminder: #${ticket.code} at 50% SLA (${sla.formattedRemaining} left).`,
              whatsappPreview: `⏰ *50% SLA Reminder — #${ticket.code}*\nRemaining: ${sla.formattedRemaining}`,
              createdAt: newNow,
              read: false,
              variant: 'warning',
            });
          }

          if (sla.shouldRemind80 && !reminded80) {
            reminded80 = true;
            timeline.push({
              id: `tl-${ticket.code}-r80-${newNow}`,
              timestamp: newNow,
              type: 'reminded',
              actor: 'System',
              actorName: 'SLA Monitor',
              title: '80% SLA Critical Warning Sent',
              description: `80% of ${sla.slaHours}h SLA elapsed. Urgent warning sent to ${ticket.assignedOfficerName}.`,
            });
            newNotifs.push({
              id: `notif-r80-${ticket.code}-${newNow}`,
              targetRole: 'officer',
              targetOfficerId: ticket.assignedOfficerId,
              ticketId: ticket.id,
              ticketCode: ticket.code,
              title: `80% SLA Urgent Warning: ${ticket.code}`,
              message: `Immediate action needed on ${ticket.title}.`,
              smsPreview: `[NagarSetu] URGENT: #${ticket.code} at 80% SLA! Breach imminent.`,
              whatsappPreview: `🚨 *80% SLA Warning — #${ticket.code}*\nRemaining: ${sla.formattedRemaining}`,
              createdAt: newNow,
              read: false,
              variant: 'danger',
            });
          }

          if (sla.targetEscalationLevel > escalationLevel) {
            escalationLevel = sla.targetEscalationLevel;
            escalatedAt = newNow;
            const escLabel = ESCALATION_LABELS[escalationLevel];
            timeline.push({
              id: `tl-${ticket.code}-esc-${escalationLevel}-${newNow}`,
              timestamp: newNow,
              type: 'escalated',
              actor: 'System',
              actorName: 'SLA Escalation Engine',
              title: `Auto-Escalated to ${escLabel}`,
              description: `SLA (${sla.slaHours}h) breached (${sla.percentElapsed}% elapsed).`,
            });
            newAudit.push({
              id: `aud-esc-${ticket.code}-${newNow}`,
              timestamp: newNow,
              ticketId: ticket.id,
              ticketCode: ticket.code,
              actor: 'System',
              actorName: 'SLA Escalation Engine',
              action: `Escalated to Level ${escalationLevel}`,
              details: `${ticket.code} breached ${sla.slaHours}h SLA -> ${escLabel}`,
            });
            newNotifs.push({
              id: `notif-esc-${ticket.code}-${newNow}`,
              targetRole: 'admin',
              ticketId: ticket.id,
              ticketCode: ticket.code,
              title: `SLA Breach -> ${escLabel}: ${ticket.code}`,
              message: `${ticket.title} (${ticket.wardName}) breached SLA and escalated.`,
              smsPreview: `[NagarSetu] ESCALATION L${escalationLevel}: #${ticket.code} breached SLA.`,
              whatsappPreview: `🔺 *Escalated to ${escLabel}*\nTicket: #${ticket.code}\nWard: ${ticket.wardName}\nStatus: ${sla.formattedRemaining}`,
              createdAt: newNow,
              read: false,
              variant: 'danger',
            });
          }

          return {
            ...ticket,
            priority: updatedPriority,
            slaHours: sla.slaHours,
            reminded50,
            reminded80,
            escalationLevel,
            escalatedAt,
            timeline,
          };
        });

        set({
          simulatedNow: newNow,
          tickets: updatedTickets,
          notifications: [...newNotifs, ...state.notifications].slice(0, 80),
          auditLog: [...newAudit, ...state.auditLog].slice(0, 120),
        });
      },

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        })),

      startGuidedDemo: () => set({ guidedDemo: { active: true, step: 0 } }),
      setGuidedDemoStep: (step) => set({ guidedDemo: { active: true, step } }),
      stopGuidedDemo: () => set({ guidedDemo: { active: false, step: 0 } }),

      resetDemoData: () => {
        set(buildInitialState());
      },
    }),
    {
      name: 'nagarsetu-grievance-store-v1',
    }
  )
);
