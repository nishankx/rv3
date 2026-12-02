export type Role = 'citizen' | 'officer' | 'admin';

export type Category =
  | 'Pothole & Road Damage'
  | 'Garbage & Waste'
  | 'Streetlight Failure'
  | 'Water Leakage'
  | 'Drainage & Flooding'
  | 'Fallen Tree / Obstruction'
  | 'Sewage Overflow'
  | 'Public Safety Hazard';

export type Severity = 'Low' | 'Medium' | 'High' | 'Critical';

export type PriorityBand = 'P1' | 'P2' | 'P3' | 'P4';

export type TicketStatus =
  | 'Submitted'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Closed'
  | 'Disputed';

export type EscalationLevel = 0 | 1 | 2 | 3;

export interface Department {
  id: string;
  name: string;
  shortName: string;
  headName: string;
  seniorEngineerName: string;
}

export interface Officer {
  id: string;
  name: string;
  departmentId: string;
  departmentName: string;
  wardIds: string[];
  avatarInitials: string;
  phone: string;
}

export interface Ward {
  id: string;
  number: number;
  name: string;
  zone: string;
  center: [number, number];
}

export interface Landmark {
  id: string;
  name: string;
  type: 'school' | 'hospital';
  lat: number;
  lng: number;
  wardId: string;
}

export interface AIClassificationResult {
  category: Category;
  severity: Severity;
  departmentId: string;
  departmentName: string;
  confidence: number;
  reasoning: string[];
  detectedKeywords: string[];
  imageHintUsed?: string;
  aiGenerated: true;
  userOverridden?: boolean;
}

export interface PriorityFactors {
  severity: number; // max 25
  affectedCitizens: number; // max 20
  schoolHospitalProximity: number; // max 15
  safetyRisk: number; // max 20
  ageDays: number; // max 15
  repeatLocation: number; // max 5
}

export interface PriorityBreakdown {
  total: number; // 0-100
  band: PriorityBand;
  factors: PriorityFactors;
  nearestLandmark?: {
    name: string;
    type: 'school' | 'hospital';
    distanceMeters: number;
  };
}

export interface LinkedReporter {
  id: string;
  name: string;
  phone: string;
  avatarColor: string;
  reportedAt: number;
  comment: string;
  photoUrl?: string;
  voiceTranscript?: string;
  notifySms: boolean;
  notifyWhatsapp: boolean;
}

export interface TimelineEvent {
  id: string;
  timestamp: number;
  type:
    | 'created'
    | 'classified'
    | 'merged'
    | 'prioritised'
    | 'assigned'
    | 'reassigned'
    | 'status_changed'
    | 'reminded'
    | 'escalated'
    | 'resolved'
    | 'verified'
    | 'disputed'
    | 'closed';
  actor: 'Citizen' | 'AI' | 'Officer' | 'Admin' | 'System';
  actorName: string;
  title: string;
  description: string;
}

export interface AIVerificationResult {
  status: 'resolved' | 'partial' | 'still_visible';
  label: 'Issue appears resolved' | 'Partially resolved' | 'Issue still visible';
  confidence: number;
  explanation: string;
  checkedAt: number;
  afterPhotoName?: string;
  aiGenerated: true;
}

export interface Ticket {
  id: string;
  code: string; // e.g., GRV-1042
  title: string;
  description: string;
  category: Category;
  severity: Severity;
  departmentId: string;
  departmentName: string;
  wardId: string;
  wardName: string;
  lat: number;
  lng: number;
  address: string;
  status: TicketStatus;
  createdAt: number;
  updatedAt: number;
  assignedOfficerId: string;
  assignedOfficerName: string;
  assignedAt: number;
  beforePhotoUrl?: string;
  beforePhotoName?: string;
  afterPhotoUrl?: string;
  afterPhotoName?: string;
  officerRemarks?: string;
  voiceAudioUrl?: string;
  voiceTranscript?: string;
  aiClassification: AIClassificationResult;
  priority: PriorityBreakdown;
  reporters: LinkedReporter[];
  timeline: TimelineEvent[];
  slaHours: number;
  slaStartedAt: number;
  reminded50: boolean;
  reminded80: boolean;
  escalationLevel: EscalationLevel;
  escalatedAt?: number;
  resolvedAt?: number;
  closedAt?: number;
  verification?: AIVerificationResult;
  citizenConfirmation?: 'pending' | 'confirmed' | 'disputed';
  disputeReason?: string;
  previousComplaintsAtLocation: number;
}

export interface AppNotification {
  id: string;
  targetRole: Role | 'all';
  targetOfficerId?: string;
  ticketId: string;
  ticketCode: string;
  title: string;
  message: string;
  smsPreview: string;
  whatsappPreview: string;
  createdAt: number;
  read: boolean;
  variant: 'info' | 'warning' | 'danger' | 'success';
}

export interface AuditLogEntry {
  id: string;
  timestamp: number;
  ticketId: string;
  ticketCode: string;
  actor: 'AI' | 'System' | 'Officer' | 'Admin' | 'Citizen';
  actorName: string;
  action: string;
  details: string;
}

export interface DemoImageOption {
  id: string;
  label: string;
  filename: string;
  url: string;
  categoryHint: Category;
  kind: 'before' | 'after' | 'unrelated';
  description: string;
}
