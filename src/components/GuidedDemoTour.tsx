import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';
import { useGrievanceStore } from '../store/useGrievanceStore';

const TOUR_STEPS = [
  {
    title: '1. Submit Multimodal Complaint',
    description:
      'Use "Auto-fill Hero Demo" to submit an Indiranagar pothole report near Government Primary School with photo, voice, and GPS pin.',
    actionLabel: 'Open Report Wizard',
    route: '/citizen',
    role: 'citizen' as const,
  },
  {
    title: '2. AI Classification & Duplicate Merge',
    description:
      'Because this pothole is within 50m of seeded #GRV-1042 (24 reports), AI detects the duplicate and merges your report as the 25th citizen.',
    actionLabel: 'Inspect #GRV-1042',
    route: '/ticket/tkt-GRV-1042',
    role: 'citizen' as const,
  },
  {
    title: '3. Transparent Priority & Assignment',
    description:
      'Review the 6-factor Priority Breakdown (Severity, Citizens, School Proximity, Safety, Age, Repeat Location) and auto-assignment to Ravi Kumar.',
    actionLabel: 'View Breakdown',
    route: '/ticket/tkt-GRV-1042',
    role: 'citizen' as const,
  },
  {
    title: '4. Time Travel -> Escalation',
    description:
      'Advance the simulated clock by +1 day to trigger SLA warnings and automatic Level 1 / 2 / 3 escalations on the Commissioner Kanban.',
    actionLabel: 'Advance +1 Day Now',
    route: '/admin',
    role: 'admin' as const,
    timeTravelHours: 24,
  },
  {
    title: '5. Officer Resolution & AI Verification',
    description:
      'Switch to Officer Ravi Kumar, open #GRV-1042, and test both "Pothole Fixed (After)" and "Unrelated Park (Fail Demo)" with the Before/After slider.',
    actionLabel: 'Open Officer Workspace',
    route: '/officer',
    role: 'officer' as const,
  },
  {
    title: '6. Citizen Confirmation or Dispute',
    description:
      'Return to Citizen Priya Sharma to Confirm closure or Dispute—reopening the ticket, boosting priority, and notifying the supervisor.',
    actionLabel: 'View My Reports',
    route: '/citizen/complaints',
    role: 'citizen' as const,
  },
];

export const GuidedDemoTour: React.FC = () => {
  const {
    guidedDemo,
    setGuidedDemoStep,
    stopGuidedDemo,
    setRole,
    advanceTime,
  } = useGrievanceStore();
  const navigate = useNavigate();

  if (!guidedDemo.active) return null;

  const current = TOUR_STEPS[guidedDemo.step] ?? TOUR_STEPS[0];
  const isLast = guidedDemo.step === TOUR_STEPS.length - 1;

  const handleStepAction = () => {
    setRole(current.role);
    if (current.timeTravelHours) {
      advanceTime(current.timeTravelHours);
    }
    navigate(current.route);
  };

  return (
    <div className="fixed bottom-4 left-4 z-40 max-w-md w-[calc(100%-2rem)]">
      <div className="bg-white rounded-2xl shadow-xl border border-[#5C3473]/30 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F6F0F8] text-[#5C3473] font-mono text-[10px] font-medium uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            Step {guidedDemo.step + 1} of {TOUR_STEPS.length}
          </span>
          <button
            onClick={stopGuidedDemo}
            aria-label="Close guided demo"
            className="p-1 rounded-full hover:bg-[#EFEAE0] text-[#677073] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-[#162A2F]">
            {current.title}
          </h4>
          <p className="text-xs text-[#596366] mt-1 leading-relaxed">
            {current.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            onClick={handleStepAction}
            className="px-4 py-2 rounded-full bg-[#5C3473] hover:bg-[#49275C] text-white text-xs font-medium transition-colors cursor-pointer"
          >
            {current.actionLabel}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              disabled={guidedDemo.step === 0}
              onClick={() => setGuidedDemoStep(guidedDemo.step - 1)}
              className="p-2 rounded-full border border-[#E2DDD2] text-[#596366] disabled:opacity-35 hover:bg-[#FAF8F4] cursor-pointer"
              aria-label="Previous step"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            {!isLast ? (
              <button
                onClick={() => {
                  const next = guidedDemo.step + 1;
                  setGuidedDemoStep(next);
                  const nextStep = TOUR_STEPS[next];
                  setRole(nextStep.role);
                  navigate(nextStep.route);
                }}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#162A2F] hover:bg-[#0E1E22] text-white text-xs font-medium cursor-pointer"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={stopGuidedDemo}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#1D6B52] hover:bg-[#165541] text-white text-xs font-medium cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
