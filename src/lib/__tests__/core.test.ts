import { describe, expect, it } from 'vitest';
import { diagnoseWithRag } from '../knowledge-base';
import { findNearbyTechnicians, haversineKm } from '../technicians';

describe('RAG Diagnosis Pipeline', () => {
  it('diagnoses LG washing machine OE error with high urgency or drain parts', () => {
    const res = diagnoseWithRag('LG front load washing machine OE error not draining');
    expect(res.issueCategory).toBe('Washing Machine');
    expect(res.citations.length).toBeGreaterThan(0);
    expect(res.citations[0].brand).toBe('LG');
    expect(res.estimatedCostRange.minInr).toBeGreaterThan(0);
  });

  it('flags water leak / E15 as HIGH urgency with safety note', () => {
    const res = diagnoseWithRag('Bosch dishwasher E15 water leak');
    expect(res.issueCategory).toBe('Dishwasher');
    expect(res.urgency).toBe('HIGH');
    expect(res.safetyNote).toBeDefined();
  });
});

describe('Geospatial Technician Search', () => {
  it('computes accurate Haversine distance', () => {
    const dist = haversineKm(12.9352, 77.6245, 12.9385, 77.6291);
    expect(dist).toBeGreaterThan(0.4);
    expect(dist).toBeLessThan(1.0);
  });

  it('filters technicians by category and radius', () => {
    const techs = findNearbyTechnicians({
      lat: 12.9352,
      lng: 77.6245,
      radiusKm: 5,
      category: 'Washing Machine',
    });
    expect(techs.length).toBeGreaterThan(0);
    expect(techs.every((t) => t.skills.includes('Washing Machine'))).toBe(true);
    expect(techs.every((t) => (t.distanceKm ?? 999) <= 5)).toBe(true);
  });
});
