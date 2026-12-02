import { EscalationLevel, PriorityBand } from '../types';

export const SLA_HOURS_BY_PRIORITY: Record<PriorityBand, number> = {
  P1: 24,
  P2: 72,
  P3: 168, // 7 days
  P4: 336, // 14 days
};

export const ESCALATION_LABELS: Record<EscalationLevel, string> = {
  0: 'On Track (Assigned Officer)',
  1: 'Level 1: Senior Engineer',
  2: 'Level 2: Department Head',
  3: 'Level 3: Municipal Commissioner',
};

export interface SLAStatus {
  slaHours: number;
  elapsedHours: number;
  remainingHours: number;
  percentElapsed: number; // 0 to 100+
  isBreached: boolean;
  shouldRemind50: boolean;
  shouldRemind80: boolean;
  targetEscalationLevel: EscalationLevel;
  healthColor: 'green' | 'amber' | 'red';
  formattedRemaining: string;
}

export function evaluateSLA(params: {
  priorityBand: PriorityBand;
  slaStartedAt: number;
  now: number;
  isResolvedOrClosed: boolean;
}): SLAStatus {
  const slaHours = SLA_HOURS_BY_PRIORITY[params.priorityBand];
  const elapsedHours = Math.max(0, (params.now - params.slaStartedAt) / (1000 * 60 * 60));
  const remainingHours = slaHours - elapsedHours;
  const percentElapsed = Math.round((elapsedHours / slaHours) * 100);
  const isBreached = !params.isResolvedOrClosed && remainingHours <= 0;

  let targetEscalationLevel: EscalationLevel = 0;
  if (!params.isResolvedOrClosed) {
    if (percentElapsed >= 150) targetEscalationLevel = 3;
    else if (percentElapsed >= 125) targetEscalationLevel = 2;
    else if (percentElapsed >= 100) targetEscalationLevel = 1;
  }

  let healthColor: 'green' | 'amber' | 'red' = 'green';
  if (percentElapsed >= 80 || isBreached) healthColor = 'red';
  else if (percentElapsed >= 50) healthColor = 'amber';

  return {
    slaHours,
    elapsedHours: Number(elapsedHours.toFixed(1)),
    remainingHours: Number(remainingHours.toFixed(1)),
    percentElapsed,
    isBreached,
    shouldRemind50: !params.isResolvedOrClosed && percentElapsed >= 50,
    shouldRemind80: !params.isResolvedOrClosed && percentElapsed >= 80,
    targetEscalationLevel,
    healthColor,
    formattedRemaining: formatHoursDuration(remainingHours),
  };
}

export function formatHoursDuration(hours: number): string {
  const abs = Math.abs(hours);
  const prefix = hours < 0 ? 'Overdue by ' : '';
  if (abs < 1) {
    const mins = Math.max(1, Math.round(abs * 60));
    return `${prefix}${mins}m`;
  }
  if (abs < 24) {
    return `${prefix}${Math.round(abs)}h`;
  }
  const days = Math.floor(abs / 24);
  const remH = Math.round(abs % 24);
  return remH > 0 ? `${prefix}${days}d ${remH}h` : `${prefix}${days}d`;
}
