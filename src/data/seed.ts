import {
  AuditLogEntry,
  Category,
  DemoImageOption,
  Department,
  Landmark,
  Officer,
  Severity,
  Ticket,
  TicketStatus,
  Ward,
} from '../types';
import { computePriorityScore } from '../services/priority';
import { evaluateSLA, SLA_HOURS_BY_PRIORITY } from '../services/sla';
import { autoAssignOfficer } from '../services/assignment';

export const DEPARTMENTS: Department[] = [
  {
    id: 'dept-roads',
    name: 'Road Maintenance',
    shortName: 'Roads',
    headName: 'Ananya Deshmukh (Chief Engineer)',
    seniorEngineerName: 'Suresh Gowda (Sr. Engineer)',
  },
  {
    id: 'dept-swm',
    name: 'Solid Waste Management',
    shortName: 'SWM',
    headName: 'Vikramaditya Rao (Joint Director)',
    seniorEngineerName: 'Meenakshi Nair (Sr. Health Inspector)',
  },
  {
    id: 'dept-elec',
    name: 'Electrical & Streetlights',
    shortName: 'Electrical',
    headName: 'Prakash Shetty (Superintending Eng.)',
    seniorEngineerName: 'Deepak Hegde (Sr. Electrical Eng.)',
  },
  {
    id: 'dept-water',
    name: 'Water Supply & Sewerage',
    shortName: 'BWSSB',
    headName: 'Kavitha Murthy (Chief Eng. Water)',
    seniorEngineerName: 'Ramesh Babu (Asst. Exec. Eng.)',
  },
  {
    id: 'dept-storm',
    name: 'Stormwater Drains',
    shortName: 'SWD',
    headName: 'Nitin Kulkarni (Chief Eng. SWD)',
    seniorEngineerName: 'Harishankar P (Sr. Hydro Engineer)',
  },
];

export const WARDS: Ward[] = [
  { id: 'ward-12', number: 12, name: 'Indiranagar', zone: 'East', center: [12.9784, 77.6408] },
  { id: 'ward-151', number: 151, name: 'Koramangala', zone: 'South', center: [12.9352, 77.6245] },
  { id: 'ward-153', number: 153, name: 'Jayanagar', zone: 'South', center: [12.9299, 77.5838] },
  { id: 'ward-84', number: 84, name: 'Whitefield', zone: 'Mahadevapura', center: [12.9698, 77.7499] },
  { id: 'ward-45', number: 45, name: 'Malleshwaram', zone: 'West', center: [13.0055, 77.5692] },
  { id: 'ward-174', number: 174, name: 'HSR Layout', zone: 'Bommanahalli', center: [12.9121, 77.6446] },
];

export const OFFICERS: Officer[] = [
  {
    id: 'off-ravi',
    name: 'Ravi Kumar',
    departmentId: 'dept-roads',
    departmentName: 'Road Maintenance',
    wardIds: ['ward-12', 'ward-84'],
    avatarInitials: 'RK',
    phone: '+91 98450 11223',
  },
  {
    id: 'off-arjun',
    name: 'Arjun Reddy',
    departmentId: 'dept-roads',
    departmentName: 'Road Maintenance',
    wardIds: ['ward-151', 'ward-153', 'ward-45', 'ward-174'],
    avatarInitials: 'AR',
    phone: '+91 98450 22334',
  },
  {
    id: 'off-lakshmi',
    name: 'Lakshmi Devi',
    departmentId: 'dept-swm',
    departmentName: 'Solid Waste Management',
    wardIds: ['ward-12', 'ward-151', 'ward-153', 'ward-84', 'ward-45', 'ward-174'],
    avatarInitials: 'LD',
    phone: '+91 98450 33445',
  },
  {
    id: 'off-karthik',
    name: 'Karthik Bhat',
    departmentId: 'dept-elec',
    departmentName: 'Electrical & Streetlights',
    wardIds: ['ward-12', 'ward-151', 'ward-153', 'ward-84', 'ward-45', 'ward-174'],
    avatarInitials: 'KB',
    phone: '+91 98450 44556',
  },
  {
    id: 'off-sneha',
    name: 'Sneha Patil',
    departmentId: 'dept-water',
    departmentName: 'Water Supply & Sewerage',
    wardIds: ['ward-12', 'ward-151', 'ward-153', 'ward-84', 'ward-45', 'ward-174'],
    avatarInitials: 'SP',
    phone: '+91 98450 55667',
  },
  {
    id: 'off-manoj',
    name: 'Manoj Verma',
    departmentId: 'dept-storm',
    departmentName: 'Stormwater Drains',
    wardIds: ['ward-12', 'ward-151', 'ward-153', 'ward-84', 'ward-45', 'ward-174'],
    avatarInitials: 'MV',
    phone: '+91 98450 66778',
  },
];

export const LANDMARKS: Landmark[] = [
  // 6 Schools
  { id: 'lm-s1', name: 'Government Primary School, Indiranagar', type: 'school', lat: 12.9788, lng: 77.6411, wardId: 'ward-12' },
  { id: 'lm-s2', name: 'National Public School, Koramangala', type: 'school', lat: 12.9365, lng: 77.6231, wardId: 'ward-151' },
  { id: 'lm-s3', name: 'Vijaya High School, Jayanagar', type: 'school', lat: 12.9312, lng: 77.5845, wardId: 'ward-153' },
  { id: 'lm-s4', name: 'Whitefield Global School', type: 'school', lat: 12.9712, lng: 77.7514, wardId: 'ward-84' },
  { id: 'lm-s5', name: 'Malleshwaram Govt Girls High School', type: 'school', lat: 13.0068, lng: 77.5705, wardId: 'ward-45' },
  { id: 'lm-s6', name: 'HSR Layout Public School', type: 'school', lat: 12.9135, lng: 77.6458, wardId: 'ward-174' },
  // 4 Hospitals
  { id: 'lm-h1', name: 'Manipal Hospital, HAL Old Airport Rd', type: 'hospital', lat: 12.9592, lng: 77.648, wardId: 'ward-12' },
  { id: 'lm-h2', name: 'St. John’s Medical College Hospital', type: 'hospital', lat: 12.9293, lng: 77.6205, wardId: 'ward-151' },
  { id: 'lm-h3', name: 'Jayadeva Institute of Cardiology', type: 'hospital', lat: 12.9182, lng: 77.5996, wardId: 'ward-153' },
  { id: 'lm-h4', name: 'KC General Hospital, Malleshwaram', type: 'hospital', lat: 12.9964, lng: 77.5689, wardId: 'ward-45' },
];

export const DEMO_IMAGES: DemoImageOption[] = [
  {
    id: 'img-pothole-before',
    label: 'Pothole (Before)',
    filename: 'pothole_before.svg',
    url: '/demo-images/pothole_before.svg',
    categoryHint: 'Pothole & Road Damage',
    kind: 'before',
    description: 'Deep water-logged pothole on asphalt road',
  },
  {
    id: 'img-pothole-after',
    label: 'Pothole Fixed (After)',
    filename: 'pothole_after.svg',
    url: '/demo-images/pothole_after.svg',
    categoryHint: 'Pothole & Road Damage',
    kind: 'after',
    description: 'Freshly resurfaced asphalt with road markings',
  },
  {
    id: 'img-garbage-before',
    label: 'Garbage Dump (Before)',
    filename: 'garbage_before.svg',
    url: '/demo-images/garbage_before.svg',
    categoryHint: 'Garbage & Waste',
    kind: 'before',
    description: 'Overflowing municipal bin with scattered waste',
  },
  {
    id: 'img-garbage-after',
    label: 'Garbage Cleared (After)',
    filename: 'garbage_after.svg',
    url: '/demo-images/garbage_after.svg',
    categoryHint: 'Garbage & Waste',
    kind: 'after',
    description: 'Clean sanitized bin and cleared pavement',
  },
  {
    id: 'img-streetlight-before',
    label: 'Broken Streetlight',
    filename: 'streetlight_before.svg',
    url: '/demo-images/streetlight_before.svg',
    categoryHint: 'Streetlight Failure',
    kind: 'before',
    description: 'Dark streetlamp pole with no power',
  },
  {
    id: 'img-waterleak-before',
    label: 'Water Pipe Burst',
    filename: 'waterleak_before.svg',
    url: '/demo-images/waterleak_before.svg',
    categoryHint: 'Water Leakage',
    kind: 'before',
    description: 'Main water pipeline leaking onto road',
  },
  {
    id: 'img-unrelated',
    label: 'Unrelated Park (Fail Demo)',
    filename: 'unrelated_park.svg',
    url: '/demo-images/unrelated_park.svg',
    categoryHint: 'Pothole & Road Damage',
    kind: 'unrelated',
    description: 'Use in Officer verification to trigger AI failure',
  },
];

const AVATAR_COLORS = [
  '#2563eb', '#0891b2', '#7c3aed', '#db2777', '#ea580c', '#16a34a', '#4f46e5',
];

const CITIZEN_NAMES = [
  'Aarav Nair', 'Sneha Reddy', 'Rohan Kulkarni', 'Divya Menon', 'Karthik Rao',
  'Meera Iyer', 'Siddharth Joshi', 'Anjali Verma', 'Vikram Hegde', 'Neha Gupta',
  'Pranav Shetty', 'Kavya Sharma', 'Aditya Deshmukh', 'Pooja Bhat', 'Rahul Menon',
  'Nandini Krishnan', 'Varun Gowda', 'Shruti Agarwal', 'Nikhil Pai', 'Tanvi Kamath',
  'Sandeep Murthy', 'Ishita Das', 'Gaurav Saxena', 'Ritu Chatterjee',
];

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

interface SeedSpec {
  code: string;
  title: string;
  description: string;
  category: Category;
  severity: Severity;
  wardIdx: number;
  latOffset: number;
  lngOffset: number;
  status: TicketStatus;
  ageHours: number;
  reporterCount: number;
  repeatLocation: number;
  beforePhotoUrl?: string;
  beforePhotoName?: string;
  afterPhotoUrl?: string;
  afterPhotoName?: string;
  address: string;
}

const SEED_SPECS: SeedSpec[] = [
  // HERO DEMO TICKET: GRV-1042 — Pothole near Government Primary School, Indiranagar (24 reporters!)
  {
    code: 'GRV-1042',
    title: 'Deep pothole near Government Primary School gate',
    description:
      'Large, deep pothole (gaddha) filled with rainwater right outside Government Primary School gate on 100 Feet Road. Multiple two-wheelers skidded and children are at accident risk for weeks.',
    category: 'Pothole & Road Damage',
    severity: 'Critical',
    wardIdx: 0,
    latOffset: 0.0,
    lngOffset: 0.0,
    status: 'In Progress',
    ageHours: 19, // 19h into 24h SLA -> near breach (79%)!
    reporterCount: 24,
    repeatLocation: 3,
    beforePhotoUrl: '/demo-images/pothole_before.svg',
    beforePhotoName: 'pothole_before.svg',
    address: '100 Feet Road, Near Govt Primary School, Indiranagar (Ward 12), Bengaluru',
  },
  {
    code: 'GRV-1041',
    title: 'Overflowing garbage blackspot at 80ft Road corner',
    description: 'Huge pile of kachra and wet waste uncollected for 5 days causing foul smell and stray dogs near residential lane.',
    category: 'Garbage & Waste',
    severity: 'High',
    wardIdx: 1,
    latOffset: 0.002,
    lngOffset: -0.001,
    status: 'Assigned',
    ageHours: 78, // Breached 72h P2 SLA -> Level 1 escalated!
    reporterCount: 9,
    repeatLocation: 2,
    beforePhotoUrl: '/demo-images/garbage_before.svg',
    beforePhotoName: 'garbage_before.svg',
    address: '80 Feet Road, 4th Block, Koramangala (Ward 151), Bengaluru',
  },
  {
    code: 'GRV-1040',
    title: '6 consecutive streetlights out near Jayadeva flyover',
    description: 'Complete darkness along service road for 2 weeks. High accident and safety risk for night commuters.',
    category: 'Streetlight Failure',
    severity: 'Critical',
    wardIdx: 2,
    latOffset: -0.003,
    lngOffset: 0.004,
    status: 'Assigned',
    ageHours: 38, // Breached 24h P1 SLA -> Level 3 Commissioner!
    reporterCount: 14,
    repeatLocation: 1,
    beforePhotoUrl: '/demo-images/streetlight_before.svg',
    beforePhotoName: 'streetlight_before.svg',
    address: 'Bannerghatta Main Rd, Near Jayadeva Hospital, Jayanagar (Ward 153), Bengaluru',
  },
  {
    code: 'GRV-1039',
    title: 'BWSSB main water pipeline burst wasting drinking water',
    description: 'Continuous water leakage flooding the junction since yesterday morning. Low pressure in nearby apartments.',
    category: 'Water Leakage',
    severity: 'Critical',
    wardIdx: 0,
    latOffset: -0.005,
    lngOffset: 0.006,
    status: 'In Progress',
    ageHours: 14,
    reporterCount: 11,
    repeatLocation: 1,
    beforePhotoUrl: '/demo-images/waterleak_before.svg',
    beforePhotoName: 'waterleak_before.svg',
    address: '12th Main, HAL 2nd Stage, Indiranagar (Ward 12), Bengaluru',
  },
  {
    code: 'GRV-1038',
    title: 'Clogged stormwater drain causing knee-deep waterlogging',
    description: 'Nala blocked with plastic debris near Whitefield Main Road bus stop.',
    category: 'Drainage & Flooding',
    severity: 'High',
    wardIdx: 3,
    latOffset: 0.001,
    lngOffset: 0.002,
    status: 'Assigned',
    ageHours: 55,
    reporterCount: 7,
    repeatLocation: 2,
    address: 'ITPL Main Road, Whitefield (Ward 84), Bengaluru',
  },
  {
    code: 'GRV-1037',
    title: 'Uprooted rain tree blocking 18th Cross carriageway',
    description: 'Large fallen tree branch resting on parked car and blocking morning school bus route.',
    category: 'Fallen Tree / Obstruction',
    severity: 'Critical',
    wardIdx: 4,
    latOffset: 0.001,
    lngOffset: 0.001,
    status: 'Resolved',
    ageHours: 10,
    reporterCount: 6,
    repeatLocation: 0,
    address: '18th Cross, Sampige Road, Malleshwaram (Ward 45), Bengaluru',
  },
  {
    code: 'GRV-1036',
    title: 'Open manhole with sewage overflow outside clinic',
    description: 'Toxic sewage overflowing onto footpath for 4 days near HSR Sector 2.',
    category: 'Sewage Overflow',
    severity: 'Critical',
    wardIdx: 5,
    latOffset: 0.002,
    lngOffset: -0.002,
    status: 'Assigned',
    ageHours: 29, // Breached 24h P1 -> Level 1
    reporterCount: 8,
    repeatLocation: 2,
    address: '27th Main, Sector 2, HSR Layout (Ward 174), Bengaluru',
  },
  {
    code: 'GRV-1035',
    title: 'Sparking electric junction box near pedestrian crossing',
    description: 'Exposed live wire and sparks noticed during evening drizzle. Immediate public safety hazard.',
    category: 'Public Safety Hazard',
    severity: 'Critical',
    wardIdx: 1,
    latOffset: -0.002,
    lngOffset: -0.003,
    status: 'In Progress',
    ageHours: 8,
    reporterCount: 5,
    repeatLocation: 0,
    address: '1st Cross, 5th Block, Koramangala (Ward 151), Bengaluru',
  },
  {
    code: 'GRV-1034',
    title: 'Broken asphalt near Indiranagar Metro Station',
    description: 'Uneven road surface causing traffic bottleneck during peak hours.',
    category: 'Pothole & Road Damage',
    severity: 'Medium',
    wardIdx: 0,
    latOffset: 0.004,
    lngOffset: -0.003,
    status: 'Resolved',
    ageHours: 65,
    reporterCount: 4,
    repeatLocation: 1,
    beforePhotoUrl: '/demo-images/pothole_before.svg',
    beforePhotoName: 'pothole_before.svg',
    afterPhotoUrl: '/demo-images/pothole_after.svg',
    afterPhotoName: 'pothole_after.svg',
    address: 'CMH Road, Indiranagar (Ward 12), Bengaluru',
  },
  {
    code: 'GRV-1033',
    title: 'Uncollected segregated waste near BDA Complex',
    description: 'Auto-tipper missed collection for 3 days, bags piling up.',
    category: 'Garbage & Waste',
    severity: 'Medium',
    wardIdx: 5,
    latOffset: -0.001,
    lngOffset: 0.003,
    status: 'Closed',
    ageHours: 120,
    reporterCount: 3,
    repeatLocation: 0,
    beforePhotoUrl: '/demo-images/garbage_before.svg',
    beforePhotoName: 'garbage_before.svg',
    afterPhotoUrl: '/demo-images/garbage_after.svg',
    afterPhotoName: 'garbage_after.svg',
    address: '14th Main, HSR Layout (Ward 174), Bengaluru',
  },
];

// Generate 32 more varied complaints so we have 42 total across all 8 categories, 6 wards, 5 depts, 6 officers
const EXTRA_TEMPLATES: Array<{
  title: string;
  desc: string;
  category: Category;
  severity: Severity;
  status: TicketStatus;
}> = [
  { title: 'Crater at bus bay junction', desc: 'Asphalt eroded near bus stop causing skidding.', category: 'Pothole & Road Damage', severity: 'High', status: 'Assigned' },
  { title: 'Flickering LED pole on 9th Main', desc: 'Streetlight flickering all night creating dark spots.', category: 'Streetlight Failure', severity: 'Low', status: 'In Progress' },
  { title: 'Construction debris dumped on footpath', desc: 'Kachra and rubble blocking pedestrian walkway.', category: 'Garbage & Waste', severity: 'Medium', status: 'Assigned' },
  { title: 'Valve leak near overhead tank', desc: 'Clean water leaking continuously from corroded valve.', category: 'Water Leakage', severity: 'Medium', status: 'Resolved' },
  { title: 'Blocked roadside silt trap', desc: 'Rainwater stagnating after brief shower.', category: 'Drainage & Flooding', severity: 'Medium', status: 'Closed' },
  { title: 'Low-hanging dry tree limb over road', desc: 'Tree branch threatens passing BMTC buses.', category: 'Fallen Tree / Obstruction', severity: 'High', status: 'Assigned' },
  { title: 'Backed-up sewer line in 3rd Cross', desc: 'Gutter overflowing onto residential lane.', category: 'Sewage Overflow', severity: 'High', status: 'Disputed' },
  { title: 'Uncovered telecom pit on sidewalk', desc: 'Open pit dangerous for elderly pedestrians.', category: 'Public Safety Hazard', severity: 'High', status: 'In Progress' },
  { title: 'Sunken road patch after utility dig', desc: 'Trench not restored properly, two-wheelers at risk.', category: 'Pothole & Road Damage', severity: 'High', status: 'Assigned' },
  { title: 'Dark stretch behind community park', desc: 'Three poles non-functional for a week.', category: 'Streetlight Failure', severity: 'Medium', status: 'Closed' },
  { title: 'Overflowing community bin', desc: 'Wet waste spilling onto road.', category: 'Garbage & Waste', severity: 'High', status: 'In Progress' },
  { title: 'Broken ferrule connection leaking', desc: 'Potable water pooling near gate.', category: 'Water Leakage', severity: 'Low', status: 'Closed' },
  { title: 'Stormwater grating missing', desc: 'Open drain slot without iron grate.', category: 'Drainage & Flooding', severity: 'Critical', status: 'Assigned' },
  { title: 'Fallen neem branch after squall', desc: 'Partially blocking left lane.', category: 'Fallen Tree / Obstruction', severity: 'Medium', status: 'Resolved' },
  { title: 'Foul sewage smell from storm drain', desc: 'Illegal sewage mix in SWD.', category: 'Sewage Overflow', severity: 'Medium', status: 'Assigned' },
  { title: 'Tilted electric pole near school', desc: 'Pole leaning dangerously after truck graze.', category: 'Public Safety Hazard', severity: 'Critical', status: 'Assigned' },
];

export function createSeedData(baseNow = Date.now()): {
  tickets: Ticket[];
  auditLog: AuditLogEntry[];
} {
  const allSpecs: SeedSpec[] = [...SEED_SPECS];

  for (let i = 0; i < 32; i++) {
    const tpl = EXTRA_TEMPLATES[i % EXTRA_TEMPLATES.length];
    const wardIdx = i % WARDS.length;
    const ward = WARDS[wardIdx];
    const jitterLat = ((i * 7) % 13 - 6) * 0.0012;
    const jitterLng = ((i * 11) % 13 - 6) * 0.0012;
    const ageHours = 12 + ((i * 19) % 190);
    allSpecs.push({
      code: `GRV-${1032 - i}`,
      title: `${tpl.title} — ${ward.name}`,
      description: tpl.desc,
      category: tpl.category,
      severity: tpl.severity,
      wardIdx,
      latOffset: jitterLat,
      lngOffset: jitterLng,
      status: tpl.status,
      ageHours,
      reporterCount: 1 + (i % 5),
      repeatLocation: i % 3 === 0 ? 1 : 0,
      address: `${(i % 18) + 1}th Cross, ${ward.name} (Ward ${ward.number}), Bengaluru`,
    });
  }

  const auditLog: AuditLogEntry[] = [];

  const tickets: Ticket[] = allSpecs.map((spec, idx) => {
    const ward = WARDS[spec.wardIdx];
    const lat = Number((ward.center[0] + spec.latOffset).toFixed(5));
    const lng = Number((ward.center[1] + spec.lngOffset).toFixed(5));
    const createdAt = baseNow - spec.ageHours * HOUR;
    const { department, officer } = autoAssignOfficer({
      category: spec.category,
      wardId: ward.id,
      departments: DEPARTMENTS,
      officers: OFFICERS,
    });

    const priority = computePriorityScore({
      severity: spec.severity,
      reporterCount: spec.reporterCount,
      lat,
      lng,
      description: spec.description,
      createdAt,
      now: baseNow,
      previousComplaintsAtLocation: spec.repeatLocation,
      landmarks: LANDMARKS,
    });

    const isResolvedOrClosed = spec.status === 'Resolved' || spec.status === 'Closed';
    const slaHours = SLA_HOURS_BY_PRIORITY[priority.band];
    const slaStatus = evaluateSLA({
      priorityBand: priority.band,
      slaStartedAt: createdAt,
      now: baseNow,
      isResolvedOrClosed,
    });

    const reporters = Array.from({ length: spec.reporterCount }, (_, rIdx) => ({
      id: `rep-${spec.code}-${rIdx}`,
      name: rIdx === 0 && idx % 4 === 0 ? 'Priya Sharma' : CITIZEN_NAMES[(idx + rIdx) % CITIZEN_NAMES.length],
      phone: `+91 98${String(10000000 + ((idx * 100 + rIdx) % 89999999))}`,
      avatarColor: AVATAR_COLORS[(idx + rIdx) % AVATAR_COLORS.length],
      reportedAt: createdAt + rIdx * 22 * 60 * 1000,
      comment:
        rIdx === 0
          ? spec.description
          : `Me too — facing this same ${spec.category.toLowerCase()} issue daily.`,
      notifySms: true,
      notifyWhatsapp: rIdx % 2 === 0,
    }));

    const timeline: Ticket['timeline'] = [
      {
        id: `tl-${spec.code}-1`,
        timestamp: createdAt,
        type: 'created',
        actor: 'Citizen',
        actorName: reporters[0].name,
        title: 'Complaint Submitted',
        description: `Reported via Citizen Portal at ${spec.address}.`,
      },
      {
        id: `tl-${spec.code}-2`,
        timestamp: createdAt + 4000,
        type: 'classified',
        actor: 'AI',
        actorName: 'NagarSetu AI Engine',
        title: `Classified as ${spec.category} (${spec.severity})`,
        description: `Routed to ${department.name} with ${92 - (idx % 10)}% confidence.`,
      },
      {
        id: `tl-${spec.code}-3`,
        timestamp: createdAt + 6000,
        type: 'assigned',
        actor: 'System',
        actorName: 'Auto-Assignment Engine',
        title: `Assigned to ${officer.name}`,
        description: `${department.name}, Ward ${ward.number} (${ward.name}).`,
      },
    ];

    if (spec.reporterCount > 1) {
      timeline.push({
        id: `tl-${spec.code}-merge`,
        timestamp: createdAt + 2 * HOUR,
        type: 'merged',
        actor: 'AI',
        actorName: 'Duplicate Detector',
        title: `Merged ${spec.reporterCount - 1} nearby citizen reports`,
        description: `Grouped ${spec.reporterCount} total reports within 50m radius into ${spec.code}.`,
      });
    }

    if (slaStatus.targetEscalationLevel > 0) {
      timeline.push({
        id: `tl-${spec.code}-esc`,
        timestamp: baseNow - HOUR,
        type: 'escalated',
        actor: 'System',
        actorName: 'SLA Escalation Monitor',
        title: `Escalated to Level ${slaStatus.targetEscalationLevel}`,
        description: `SLA (${slaHours}h) breached. Escalated up the municipal chain.`,
      });
    }

    if (spec.status === 'Resolved' || spec.status === 'Closed') {
      timeline.push({
        id: `tl-${spec.code}-res`,
        timestamp: baseNow - 3 * HOUR,
        type: 'resolved',
        actor: 'Officer',
        actorName: officer.name,
        title: 'Marked Resolved with After-Photo',
        description: 'Field crew completed remediation and uploaded proof.',
      });
      timeline.push({
        id: `tl-${spec.code}-ver`,
        timestamp: baseNow - 2 * HOUR,
        type: 'verified',
        actor: 'AI',
        actorName: 'Visual Verification AI',
        title: 'AI Verification: Issue appears resolved (94%)',
        description: 'Before/After diff confirmed site restoration.',
      });
    }

    if (spec.status === 'Closed') {
      timeline.push({
        id: `tl-${spec.code}-cls`,
        timestamp: baseNow - HOUR,
        type: 'closed',
        actor: 'Citizen',
        actorName: reporters[0].name,
        title: 'Citizen Confirmed Closure',
        description: 'Citizen verified resolution and closed ticket.',
      });
    }

    if (spec.status === 'Disputed') {
      timeline.push({
        id: `tl-${spec.code}-disp`,
        timestamp: baseNow - 4 * HOUR,
        type: 'disputed',
        actor: 'Citizen',
        actorName: reporters[0].name,
        title: 'Citizen Disputed Resolution',
        description: 'Problem recurred after rain; ticket reopened with elevated priority.',
      });
    }

    auditLog.push({
      id: `aud-${spec.code}`,
      timestamp: createdAt + 5000,
      ticketId: `tkt-${spec.code}`,
      ticketCode: spec.code,
      actor: 'AI',
      actorName: 'NagarSetu AI Engine',
      action: 'Auto-Classify & Assign',
      details: `${spec.category} -> ${officer.name} (${priority.band}, score ${priority.total})`,
    });

    return {
      id: `tkt-${spec.code}`,
      code: spec.code,
      title: spec.title,
      description: spec.description,
      category: spec.category,
      severity: spec.severity,
      departmentId: department.id,
      departmentName: department.name,
      wardId: ward.id,
      wardName: ward.name,
      lat,
      lng,
      address: spec.address,
      status: spec.status,
      createdAt,
      updatedAt: baseNow - HOUR,
      assignedOfficerId: officer.id,
      assignedOfficerName: officer.name,
      assignedAt: createdAt + 6000,
      beforePhotoUrl: spec.beforePhotoUrl,
      beforePhotoName: spec.beforePhotoName,
      afterPhotoUrl: spec.afterPhotoUrl,
      afterPhotoName: spec.afterPhotoName,
      officerRemarks:
        isResolvedOrClosed ? 'Site repaired and inspected by ward engineer.' : undefined,
      aiClassification: {
        category: spec.category,
        severity: spec.severity,
        departmentId: department.id,
        departmentName: department.name,
        confidence: 92 - (idx % 10),
        reasoning: [
          `Classified under ${spec.category} based on text and location context.`,
          `Assigned ${spec.severity} severity.`,
          `Routed to ${department.name}.`,
        ],
        detectedKeywords: [spec.category.split(' ')[0].toLowerCase()],
        aiGenerated: true,
      },
      priority,
      reporters,
      timeline,
      slaHours,
      slaStartedAt: createdAt,
      reminded50: slaStatus.shouldRemind50,
      reminded80: slaStatus.shouldRemind80,
      escalationLevel: slaStatus.targetEscalationLevel,
      escalatedAt: slaStatus.targetEscalationLevel > 0 ? baseNow - HOUR : undefined,
      resolvedAt: isResolvedOrClosed ? baseNow - 3 * HOUR : undefined,
      closedAt: spec.status === 'Closed' ? baseNow - HOUR : undefined,
      verification: isResolvedOrClosed
        ? {
            status: 'resolved',
            label: 'Issue appears resolved',
            confidence: 94,
            explanation: 'Before/After comparison confirms defect remediation.',
            checkedAt: baseNow - 2 * HOUR,
            afterPhotoName: spec.afterPhotoName,
            aiGenerated: true,
          }
        : undefined,
      citizenConfirmation:
        spec.status === 'Resolved'
          ? 'pending'
          : spec.status === 'Closed'
            ? 'confirmed'
            : spec.status === 'Disputed'
              ? 'disputed'
              : undefined,
      previousComplaintsAtLocation: spec.repeatLocation,
    };
  });

  return { tickets, auditLog };
}
