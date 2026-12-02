import { describe, expect, it } from 'vitest';
import {
  findDuplicateTicket,
  haversineDistanceMeters,
  textCosineSimilarity,
} from './duplicates';
import { computePriorityScore } from './priority';
import { evaluateSLA } from './sla';
import { classifyComplaint, verifyResolutionImage } from './ai';
import { createSeedData, DEPARTMENTS, LANDMARKS } from '../data/seed';

describe('Duplicate Detection Service', () => {
  it('calculates haversine distance accurately within a few meters', () => {
    const d = haversineDistanceMeters(12.9784, 77.6408, 12.9785, 77.6409);
    expect(d).toBeGreaterThan(10);
    expect(d).toBeLessThan(25);
  });

  it('computes bag-of-words cosine similarity', () => {
    const sim = textCosineSimilarity(
      'Deep pothole near government school gate',
      'Large pothole outside school gate on 100ft road'
    );
    expect(sim).toBeGreaterThan(0.35);
  });

  it('matches seeded hero pothole GRV-1042 within 50m', () => {
    const { tickets } = createSeedData(1733150000000);
    const match = findDuplicateTicket(
      {
        category: 'Pothole & Road Damage',
        lat: 12.97855,
        lng: 77.64092,
        description: 'Big pothole gaddha outside school gate',
      },
      tickets
    );
    expect(match).not.toBeNull();
    expect(match?.ticket.code).toBe('GRV-1042');
    expect(match?.distanceMeters).toBeLessThan(50);
  });

  it('does not match when distance exceeds 50m', () => {
    const { tickets } = createSeedData(1733150000000);
    const match = findDuplicateTicket(
      {
        category: 'Pothole & Road Damage',
        lat: 12.985, // ~730m away
        lng: 77.6408,
        description: 'Deep pothole near school',
      },
      tickets
    );
    expect(match).toBeNull();
  });
});

describe('Priority Scoring Service', () => {
  it('computes weighted score and assigns P1 Critical for high-impact school-adjacent issue', () => {
    const now = 1733150000000;
    const breakdown = computePriorityScore({
      severity: 'Critical',
      reporterCount: 25,
      lat: 12.9784,
      lng: 77.6408,
      description: 'Deep pothole causing accident for children near school',
      createdAt: now - 3 * 24 * 60 * 60 * 1000,
      now,
      previousComplaintsAtLocation: 3,
      landmarks: LANDMARKS,
    });
    expect(breakdown.total).toBeGreaterThanOrEqual(80);
    expect(breakdown.band).toBe('P1');
    expect(breakdown.factors.severity).toBe(25);
    expect(breakdown.factors.affectedCitizens).toBe(20);
    expect(breakdown.factors.schoolHospitalProximity).toBe(15);
  });

  it('increases score when more citizens report or time passes', () => {
    const now = 1733150000000;
    const base = computePriorityScore({
      severity: 'Medium',
      reporterCount: 1,
      lat: 12.95,
      lng: 77.61,
      description: 'Broken road patch',
      createdAt: now,
      now,
      previousComplaintsAtLocation: 0,
      landmarks: LANDMARKS,
    });
    const laterWithDuplicates = computePriorityScore({
      severity: 'Medium',
      reporterCount: 12,
      lat: 12.95,
      lng: 77.61,
      description: 'Broken road patch',
      createdAt: now,
      now: now + 4 * 24 * 60 * 60 * 1000,
      previousComplaintsAtLocation: 0,
      landmarks: LANDMARKS,
    });
    expect(laterWithDuplicates.total).toBeGreaterThan(base.total);
  });
});

describe('SLA Monitoring & Escalation Service', () => {
  it('triggers 50% and 80% reminders and multi-level escalation as time advances', () => {
    const start = 1733150000000;
    const HOUR = 3600 * 1000;

    // P1 SLA is 24h
    const at13h = evaluateSLA({
      priorityBand: 'P1',
      slaStartedAt: start,
      now: start + 13 * HOUR,
      isResolvedOrClosed: false,
    });
    expect(at13h.shouldRemind50).toBe(true);
    expect(at13h.shouldRemind80).toBe(false);
    expect(at13h.targetEscalationLevel).toBe(0);

    const at25h = evaluateSLA({
      priorityBand: 'P1',
      slaStartedAt: start,
      now: start + 25 * HOUR,
      isResolvedOrClosed: false,
    });
    expect(at25h.isBreached).toBe(true);
    expect(at25h.targetEscalationLevel).toBe(1);

    const at37h = evaluateSLA({
      priorityBand: 'P1',
      slaStartedAt: start,
      now: start + 37 * HOUR,
      isResolvedOrClosed: false,
    });
    expect(at37h.targetEscalationLevel).toBe(3);
  });
});

describe('Simulated Multimodal AI Service', () => {
  it('classifies Hindi/Kannada transliterated terms like gaddha and kachra', () => {
    const res1 = classifyComplaint({
      text: 'Huge gaddha on road causing accident near school',
      lat: 12.9784,
      lng: 77.6408,
      departments: DEPARTMENTS,
      landmarks: LANDMARKS,
    });
    expect(res1.category).toBe('Pothole & Road Damage');
    expect(res1.severity).toBe('Critical');

    const res2 = classifyComplaint({
      text: 'Kachra pile smelling badly',
      lat: 12.9352,
      lng: 77.6245,
      departments: DEPARTMENTS,
      landmarks: LANDMARKS,
    });
    expect(res2.category).toBe('Garbage & Waste');
  });

  it('verifies after-photo success and failure paths deterministically', () => {
    const pass = verifyResolutionImage({
      beforePhotoName: 'pothole_before.svg',
      afterPhotoName: 'pothole_after.svg',
      category: 'Pothole & Road Damage',
    });
    expect(pass.status).toBe('resolved');

    const fail = verifyResolutionImage({
      beforePhotoName: 'pothole_before.svg',
      afterPhotoName: 'unrelated_park.svg',
      category: 'Pothole & Road Damage',
    });
    expect(fail.status).toBe('still_visible');
  });
});
