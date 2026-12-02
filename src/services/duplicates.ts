import { Category, Ticket } from '../types';

const EARTH_RADIUS_M = 6371000;

/**
 * Compute great-circle Haversine distance in meters between two lat/lng points.
 */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_M * c;
}

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'in', 'to', 'of',
  'for', 'near', 'with', 'this', 'that', 'it', 'very', 'has', 'have', 'been',
  'from', 'by', 'are', 'was', 'there', 'here', 'my', 'our', 'please', 'fix',
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

/**
 * Compute cosine similarity (0 to 1) on bag-of-words vectors.
 */
export function textCosineSimilarity(a: string, b: string): number {
  const tokensA = tokenize(a);
  const tokensB = tokenize(b);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const freqA = new Map<string, number>();
  const freqB = new Map<string, number>();

  for (const t of tokensA) freqA.set(t, (freqA.get(t) ?? 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) ?? 0) + 1);

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const [term, countA] of freqA.entries()) {
    magA += countA * countA;
    const countB = freqB.get(term) ?? 0;
    dot += countA * countB;
  }
  for (const countB of freqB.values()) {
    magB += countB * countB;
  }

  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export interface DuplicateMatch {
  ticket: Ticket;
  distanceMeters: number;
  textSimilarity: number;
  combinedScore: number; // 0 to 100
}

const DEFAULT_DUPLICATE_RADIUS_M = Number(
  import.meta.env?.VITE_DUPLICATE_RADIUS_METERS ?? 50
) || 50;

/**
 * Find the best open duplicate ticket matching category, <50m distance, and text similarity.
 */
export function findDuplicateTicket(
  candidate: {
    category: Category;
    lat: number;
    lng: number;
    description: string;
  },
  existingTickets: Ticket[],
  maxDistanceMeters = DEFAULT_DUPLICATE_RADIUS_M
): DuplicateMatch | null {
  const openTickets = existingTickets.filter(
    (t) => t.status !== 'Closed' && t.category === candidate.category
  );

  let bestMatch: DuplicateMatch | null = null;

  for (const ticket of openTickets) {
    const distanceMeters = haversineDistanceMeters(
      candidate.lat,
      candidate.lng,
      ticket.lat,
      ticket.lng
    );

    if (distanceMeters > maxDistanceMeters) continue;

    const textSimilarity = textCosineSimilarity(
      candidate.description,
      `${ticket.title} ${ticket.description}`
    );

    // Within 50m and same category: proximity contributes 65%, text similarity 35%
    const proximityScore = Math.max(0, 1 - distanceMeters / maxDistanceMeters);
    const combinedScore = Math.round((proximityScore * 0.65 + textSimilarity * 0.35) * 100);

    // Match if within 50m and either very close (<25m) or has meaningful text overlap (>=0.15)
    if (distanceMeters <= 25 || textSimilarity >= 0.15 || combinedScore >= 55) {
      if (!bestMatch || combinedScore > bestMatch.combinedScore) {
        bestMatch = {
          ticket,
          distanceMeters: Math.round(distanceMeters),
          textSimilarity: Number(textSimilarity.toFixed(2)),
          combinedScore: Math.min(99, Math.max(62, combinedScore)),
        };
      }
    }
  }

  return bestMatch;
}
