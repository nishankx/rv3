import { Landmark, PriorityBand, PriorityBreakdown, PriorityFactors, Severity } from '../types';
import { haversineDistanceMeters } from './duplicates';

const SEVERITY_POINTS: Record<Severity, number> = {
  Low: 7,
  Medium: 14,
  High: 20,
  Critical: 25,
};

const SAFETY_KEYWORDS = [
  'accident',
  'child',
  'children',
  'school',
  'hospital',
  'ambulance',
  'fall',
  'fallen',
  'electric',
  'spark',
  'live wire',
  'dark',
  'flood',
  'deep',
  'injury',
  'skid',
  'dangerous',
  'hazard',
  'burst',
  'sewage',
];

export function computePriorityScore(params: {
  severity: Severity;
  reporterCount: number;
  lat: number;
  lng: number;
  description: string;
  createdAt: number;
  now: number;
  previousComplaintsAtLocation: number;
  landmarks: Landmark[];
}): PriorityBreakdown {
  // 1. Severity (max 25)
  const severityScore = SEVERITY_POINTS[params.severity];

  // 2. Number of affected citizens (max 20)
  // 1 reporter -> 4, 5 -> 10, 15 -> 16, 25+ -> 20
  const affectedCitizens = Math.min(
    20,
    Math.round(3 + Math.log2(Math.max(1, params.reporterCount)) * 3.6)
  );

  // 3. Proximity to schools/hospitals (max 15)
  let nearestLandmark: PriorityBreakdown['nearestLandmark'] = undefined;
  let minDistance = Infinity;
  for (const lm of params.landmarks) {
    const d = haversineDistanceMeters(params.lat, params.lng, lm.lat, lm.lng);
    if (d < minDistance) {
      minDistance = d;
      nearestLandmark = {
        name: lm.name,
        type: lm.type,
        distanceMeters: Math.round(d),
      };
    }
  }

  let schoolHospitalProximity = 2;
  if (minDistance <= 100) schoolHospitalProximity = 15;
  else if (minDistance <= 250) schoolHospitalProximity = 12;
  else if (minDistance <= 500) schoolHospitalProximity = 9;
  else if (minDistance <= 1000) schoolHospitalProximity = 5;

  // 4. Safety risk (max 20)
  const lowerDesc = params.description.toLowerCase();
  const matchedSafety = SAFETY_KEYWORDS.filter((kw) => lowerDesc.includes(kw)).length;
  const baseSafety = params.severity === 'Critical' ? 14 : params.severity === 'High' ? 10 : 5;
  const safetyRisk = Math.min(20, baseSafety + matchedSafety * 3);

  // 5. Days since first report (max 15)
  const ageDaysFloat = Math.max(0, (params.now - params.createdAt) / (1000 * 60 * 60 * 24));
  const ageDays = Math.min(15, Math.round(ageDaysFloat * 2.5));

  // 6. Previous complaints at same location (max 5)
  const repeatLocation = Math.min(5, params.previousComplaintsAtLocation * 2);

  const factors: PriorityFactors = {
    severity: severityScore,
    affectedCitizens,
    schoolHospitalProximity,
    safetyRisk,
    ageDays,
    repeatLocation,
  };

  const total = Math.min(
    100,
    factors.severity +
      factors.affectedCitizens +
      factors.schoolHospitalProximity +
      factors.safetyRisk +
      factors.ageDays +
      factors.repeatLocation
  );

  let band: PriorityBand = 'P4';
  if (total >= 80) band = 'P1';
  else if (total >= 60) band = 'P2';
  else if (total >= 35) band = 'P3';

  return {
    total,
    band,
    factors,
    nearestLandmark,
  };
}
