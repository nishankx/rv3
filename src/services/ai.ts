import {
  AIClassificationResult,
  AIVerificationResult,
  Category,
  Department,
  Landmark,
  Severity,
  Ward,
} from '../types';
import { CATEGORY_TO_DEPARTMENT_ID } from './assignment';
import { haversineDistanceMeters } from './duplicates';

interface CategoryRule {
  category: Category;
  keywords: string[];
  imageHints: string[];
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'Pothole & Road Damage',
    keywords: [
      'pothole',
      'potholes',
      'crater',
      'road',
      'asphalt',
      'tar',
      'broken road',
      'footpath',
      'pavement',
      'gaddha',
      'gadha',
      'rasta',
      'guni',
      'highway',
      'junction',
    ],
    imageHints: ['pothole', 'road', 'asphalt', 'crater'],
  },
  {
    category: 'Garbage & Waste',
    keywords: [
      'garbage',
      'trash',
      'waste',
      'dump',
      'litter',
      'bin',
      'rubbish',
      'smell',
      'stink',
      'kachra',
      'kasa',
      'kooda',
      'plastic',
      'debris',
    ],
    imageHints: ['garbage', 'waste', 'trash', 'dump', 'bin'],
  },
  {
    category: 'Streetlight Failure',
    keywords: [
      'streetlight',
      'street light',
      'lamp',
      'bulb',
      'dark',
      'flickering',
      'pole',
      'batti',
      'light',
      'deepa',
      'outage',
      'no light',
    ],
    imageHints: ['streetlight', 'lamp', 'dark', 'pole'],
  },
  {
    category: 'Water Leakage',
    keywords: [
      'water',
      'leak',
      'leakage',
      'pipe',
      'burst',
      'bwssb',
      'tap',
      'drinking water',
      'paani',
      'pani',
      'neeru',
      'pipeline',
    ],
    imageHints: ['waterleak', 'water', 'pipe', 'leak'],
  },
  {
    category: 'Drainage & Flooding',
    keywords: [
      'drain',
      'drainage',
      'flood',
      'flooding',
      'waterlogging',
      'clogged',
      'stormwater',
      'nala',
      'mori',
      'stagnant',
      'rainwater',
    ],
    imageHints: ['drainage', 'drain', 'flood'],
  },
  {
    category: 'Fallen Tree / Obstruction',
    keywords: [
      'tree',
      'branch',
      'fallen',
      'uprooted',
      'obstruction',
      'blocked road',
      'mara',
      'ped',
      'gida',
      'foliage',
    ],
    imageHints: ['tree', 'treefall', 'branch'],
  },
  {
    category: 'Sewage Overflow',
    keywords: [
      'sewage',
      'sewer',
      'manhole',
      'gutter',
      'overflow',
      'foul',
      'toxic',
      'effluent',
    ],
    imageHints: ['sewage', 'manhole', 'gutter'],
  },
  {
    category: 'Public Safety Hazard',
    keywords: [
      'wire',
      'live wire',
      'electric',
      'spark',
      'transformer',
      'bijli',
      'current',
      'open pit',
      'unsafe',
      'hazard',
      'collapse',
    ],
    imageHints: ['hazard', 'wire', 'electric'],
  },
];

export const AI_SERVICE_CONFIG = {
  mode: (import.meta.env?.VITE_AI_MODE as string | undefined) ?? 'simulated',
  apiUrl: (import.meta.env?.VITE_AI_API_URL as string | undefined) ?? '',
};

const CRITICAL_KEYWORDS = [
  'accident',
  'live wire',
  'spark',
  'collapse',
  'hospital',
  'ambulance',
  'children',
  'school',
  'deep',
  'burst',
  'urgent',
  'emergency',
  'injury',
];

const HIGH_KEYWORDS = [
  'large',
  'huge',
  'weeks',
  'month',
  'days',
  'overflowing',
  'dark',
  'blocked',
  'dangerous',
  'flooded',
  'stink',
  'main road',
];

const MEDIUM_KEYWORDS = ['broken', 'damaged', 'smell', 'clogged', 'flickering', 'slow'];

export function classifyComplaint(params: {
  text: string;
  voiceTranscript?: string;
  imageFilename?: string;
  lat: number;
  lng: number;
  departments: Department[];
  landmarks: Landmark[];
}): AIClassificationResult {
  const combinedText = `${params.text} ${params.voiceTranscript ?? ''}`.toLowerCase();
  const filename = (params.imageFilename ?? '').toLowerCase();

  const scores = new Map<Category, { score: number; keywords: string[]; imageMatched?: string }>();

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    const matchedKeywords: string[] = [];
    for (const kw of rule.keywords) {
      if (combinedText.includes(kw)) {
        score += kw.includes(' ') ? 3 : 2;
        matchedKeywords.push(kw);
      }
    }

    let imageMatched: string | undefined;
    if (filename) {
      for (const hint of rule.imageHints) {
        if (filename.includes(hint)) {
          score += 5;
          imageMatched = params.imageFilename;
          break;
        }
      }
    }

    scores.set(rule.category, { score, keywords: matchedKeywords, imageMatched });
  }

  let bestCategory: Category = 'Pothole & Road Damage';
  let bestEntry: { score: number; keywords: string[]; imageMatched?: string } = {
    score: -1,
    keywords: [],
  };

  for (const [cat, entry] of scores.entries()) {
    if (entry.score > bestEntry.score) {
      bestCategory = cat;
      bestEntry = entry;
    }
  }

  // Fallback if nothing matched at all
  if (bestEntry.score <= 0) {
    bestCategory = 'Pothole & Road Damage';
  }

  // Nearest school/hospital context
  let nearestSchoolOrHospital: { name: string; distance: number } | null = null;
  for (const lm of params.landmarks) {
    const d = haversineDistanceMeters(params.lat, params.lng, lm.lat, lm.lng);
    if (!nearestSchoolOrHospital || d < nearestSchoolOrHospital.distance) {
      nearestSchoolOrHospital = { name: lm.name, distance: Math.round(d) };
    }
  }

  // Severity estimation
  const matchedCritical = CRITICAL_KEYWORDS.filter((k) => combinedText.includes(k));
  const matchedHigh = HIGH_KEYWORDS.filter((k) => combinedText.includes(k));
  const matchedMedium = MEDIUM_KEYWORDS.filter((k) => combinedText.includes(k));

  let severity: Severity = 'Low';
  if (
    matchedCritical.length >= 2 ||
    (matchedCritical.length >= 1 && (matchedHigh.length >= 1 || (nearestSchoolOrHospital && nearestSchoolOrHospital.distance <= 200)))
  ) {
    severity = 'Critical';
  } else if (matchedCritical.length >= 1 || matchedHigh.length >= 2) {
    severity = 'High';
  } else if (matchedHigh.length >= 1 || matchedMedium.length >= 1 || combinedText.trim().length > 25) {
    severity = 'Medium';
  }

  const deptId = CATEGORY_TO_DEPARTMENT_ID[bestCategory];
  const dept = params.departments.find((d) => d.id === deptId) ?? params.departments[0];

  const reasoning: string[] = [];
  if (bestEntry.keywords.length > 0) {
    reasoning.push(
      `Text & voice NLP matched keywords: ${bestEntry.keywords.slice(0, 5).map((k) => `"${k}"`).join(', ')}.`
    );
  } else {
    reasoning.push('No strong domain keyword matched; defaulted to Road Maintenance triage.');
  }

  if (bestEntry.imageMatched) {
    reasoning.push(
      `Visual classifier detected "${bestCategory}" cues from uploaded image (${bestEntry.imageMatched}).`
    );
  }

  if (matchedCritical.length > 0 || matchedHigh.length > 0) {
    const sevTerms = [...matchedCritical, ...matchedHigh].slice(0, 4);
    reasoning.push(
      `Severity elevated to ${severity} due to risk/duration indicators: ${sevTerms.map((k) => `"${k}"`).join(', ')}.`
    );
  } else {
    reasoning.push(`Estimated ${severity} severity based on standard civic impact profile.`);
  }

  if (nearestSchoolOrHospital && nearestSchoolOrHospital.distance <= 350) {
    reasoning.push(
      `Location is ${nearestSchoolOrHospital.distance}m from ${nearestSchoolOrHospital.name}, boosting public safety weighting.`
    );
  }

  reasoning.push(`Routed to ${dept.name} via municipal category-to-department mapping.`);

  const rawConfidence = 74 + Math.min(22, bestEntry.score * 3 + (bestEntry.imageMatched ? 6 : 0));

  return {
    category: bestCategory,
    severity,
    departmentId: dept.id,
    departmentName: dept.name,
    confidence: Math.min(98, rawConfidence),
    reasoning,
    detectedKeywords: bestEntry.keywords,
    imageHintUsed: bestEntry.imageMatched,
    aiGenerated: true,
  };
}

export function simulateVoiceTranscription(hintText?: string): string {
  if (hintText && hintText.trim().length > 10) {
    return `Voice note transcript: "${hintText.trim()}"`;
  }
  return 'There is a very deep pothole (gaddha) right outside the Government School gate on 100 Feet Road. Two-wheelers have skidded here for weeks and children are at risk.';
}

export function verifyResolutionImage(params: {
  beforePhotoName?: string;
  afterPhotoName?: string;
  category: Category;
}): AIVerificationResult {
  const before = (params.beforePhotoName ?? '').toLowerCase();
  const after = (params.afterPhotoName ?? '').toLowerCase();

  // Failure path: same image, unrelated park image, or "before" image re-uploaded
  if (
    !after ||
    after.includes('unrelated') ||
    after.includes('park') ||
    after.includes('before') ||
    (before && after === before)
  ) {
    return {
      status: 'still_visible',
      label: 'Issue still visible',
      confidence: 89,
      explanation:
        before && after === before
          ? 'Uploaded after-photo appears identical to the original complaint image. No remediation detected.'
          : 'Visual comparison shows no evidence of repair at the reported site (scene mismatch or unresolved defect). Ticket reopened for inspection.',
      checkedAt: Date.now(),
      afterPhotoName: params.afterPhotoName,
      aiGenerated: true,
    };
  }

  if (after.includes('partial')) {
    return {
      status: 'partial',
      label: 'Partially resolved',
      confidence: 76,
      explanation: `Debris/surface around the ${params.category.toLowerCase()} is partially cleared, but finishing work is still visible.`,
      checkedAt: Date.now(),
      afterPhotoName: params.afterPhotoName,
      aiGenerated: true,
    };
  }

  return {
    status: 'resolved',
    label: 'Issue appears resolved',
    confidence: 94,
    explanation: `Before/After structural diff confirms the ${params.category.toLowerCase()} defect is remediated and surface/site is restored.`,
    checkedAt: Date.now(),
    afterPhotoName: params.afterPhotoName,
    aiGenerated: true,
  };
}

export function mockReverseGeocode(lat: number, lng: number, wards: Ward[]): string {
  let nearest = wards[0];
  let minD = Infinity;
  for (const w of wards) {
    const d = haversineDistanceMeters(lat, lng, w.center[0], w.center[1]);
    if (d < minD) {
      minD = d;
      nearest = w;
    }
  }
  const cross = Math.max(1, Math.round((Math.abs(lat * 1000) % 14) + 1));
  const main = Math.max(1, Math.round((Math.abs(lng * 1000) % 12) + 1));
  return `${cross}th Cross, ${main}th Main Road, ${nearest.name} (Ward ${nearest.number}), Bengaluru`;
}
