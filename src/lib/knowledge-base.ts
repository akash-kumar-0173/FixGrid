import { DiagnosisResult, ManualChunk, UrgencyLevel } from './types';

export const MANUAL_CHUNKS: ManualChunk[] = [
  {
    id: 'lg-wm-oe',
    brand: 'LG',
    model: 'Front Load WM-F1409',
    category: 'Washing Machine',
    section: 'Section 7.2 — Drain & Error Code OE',
    errorCode: 'OE',
    content:
      'Error code OE indicates the washer is unable to drain water within 10 minutes. Common causes: clogged drain pump filter, kinked drain hose, or a failing drain pump motor.',
    parts: [
      { name: 'Drain Pump Assembly', partCostInr: 1200, laborCostInr: 450 },
      { name: 'Drain Hose', partCostInr: 350, laborCostInr: 300 },
    ],
  },
  {
    id: 'lg-wm-le',
    brand: 'LG',
    model: 'Front Load WM-F1409',
    category: 'Washing Machine',
    section: 'Section 7.4 — Motor & Error Code LE',
    errorCode: 'LE',
    content:
      'Error code LE indicates a locked rotor or hall sensor fault in the Direct Drive motor. Overloading the drum or a damaged stator hall sensor triggers this code.',
    parts: [{ name: 'Hall Sensor (Rotor Position)', partCostInr: 850, laborCostInr: 550 }],
  },
  {
    id: 'daikin-ac-u4',
    brand: 'Daikin',
    model: 'Inverter Split FTKF50',
    category: 'Air Conditioner',
    section: 'Section 5.1 — Indoor/Outdoor Communication (U4) & Cooling Loss',
    errorCode: 'U4',
    content:
      'Error U4 indicates a communication fault between indoor and outdoor units, or low refrigerant pressure causing warm air blow. Inspect inter-unit wiring, PCB relay, and flare nut gas leak.',
    parts: [
      { name: 'R32 Refrigerant Top-up + Leak Check', partCostInr: 1800, laborCostInr: 600 },
      { name: 'Outdoor PCB Capacitor', partCostInr: 650, laborCostInr: 450 },
    ],
  },
  {
    id: 'daikin-ac-water',
    brand: 'Daikin',
    model: 'Inverter Split FTKF50',
    category: 'Air Conditioner',
    section: 'Section 6.3 — Indoor Unit Water Dripping',
    content:
      'Water leaking from the indoor unit is typically caused by a blocked condensate drain pipe, algae buildup in the drain pan, or iced evaporator coils due to dirty air filters.',
    parts: [{ name: 'Jet-Pump Drain & Coil Service', partCostInr: 200, laborCostInr: 500 }],
  },
  {
    id: 'whirlpool-fridge-frost',
    brand: 'Whirlpool',
    model: 'Intellifresh 265L',
    category: 'Refrigerator',
    section: 'Section 4.2 — Freezer Cold, Fridge Warm (Defrost Fault)',
    content:
      'When the freezer is cold but the fresh food compartment is warm, the evaporator fan or defrost bi-metal thermostat/heater is faulty, causing ice blockage in the air duct.',
    parts: [
      { name: 'Defrost Thermostat & Heater', partCostInr: 750, laborCostInr: 450 },
      { name: 'Evaporator Fan Motor', partCostInr: 950, laborCostInr: 450 },
    ],
  },
  {
    id: 'bosch-dw-e15',
    brand: 'Bosch',
    model: 'Serie 4 SMS66',
    category: 'Dishwasher',
    section: 'Section 8.1 — Error E15 Watertap & Base Leak',
    errorCode: 'E15',
    content:
      'Error E15 means the AquaStop float switch in the base pan has detected water. Causes include a leaking sump seal, loose spray arm, or excess detergent suds.',
    parts: [{ name: 'Sump Seal Kit', partCostInr: 900, laborCostInr: 600 }],
  },
  {
    id: 'honda-activa-start',
    brand: 'Honda',
    model: 'Activa 6G',
    category: 'Two-Wheeler',
    section: 'Section 3.5 — Self-Start Failure & Battery Drop',
    content:
      'If the starter motor clicks or fails to crank while horn/headlight are dim, battery voltage is below 12.2V or the starter relay solenoid has corroded contacts.',
    parts: [
      { name: '12V 4Ah AGM Battery', partCostInr: 1150, laborCostInr: 200 },
      { name: 'Starter Relay Solenoid', partCostInr: 320, laborCostInr: 200 },
    ],
  },
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

export function diagnoseWithRag(query: string): DiagnosisResult {
  const queryTokens = tokenize(query);
  const scored = MANUAL_CHUNKS.map((chunk) => {
    const corpus = `${chunk.brand} ${chunk.model} ${chunk.category} ${chunk.section} ${chunk.errorCode ?? ''} ${chunk.content}`;
    const corpusTokens = new Set(tokenize(corpus));
    let hits = 0;
    for (const token of queryTokens) {
      if (corpusTokens.has(token)) hits += 1;
      if (chunk.errorCode && token === chunk.errorCode.toLowerCase()) hits += 3;
    }
    const score = queryTokens.length > 0 ? Math.min(0.98, hits / Math.max(3, queryTokens.length * 0.6)) : 0;
    return { chunk, score };
  })
    .sort((a, b) => b.score - a.score);

  const top = scored[0];
  const matched = scored.filter((s) => s.score > 0.15).slice(0, 2);
  const citations = (matched.length > 0 ? matched : [top]).map((item) => ({
    id: item.chunk.id,
    brand: item.chunk.brand,
    model: item.chunk.model,
    section: item.chunk.section,
    snippet: item.chunk.content,
    score: Number(Math.max(0.42, item.score).toFixed(2)),
  }));

  const primary = top.chunk;
  const costs = primary.parts.map((p) => p.partCostInr + p.laborCostInr);
  const minInr = Math.min(...costs);
  const maxInr = costs.reduce((a, b) => a + b, 0);

  let urgency: UrgencyLevel = 'MEDIUM';
  if (/leak|water|spark|smoke|flood|e15|u4/i.test(query)) urgency = 'HIGH';
  if (/fire|shock|burn/i.test(query)) urgency = 'CRITICAL';

  return {
    summary: `Based on ${primary.brand} ${primary.model} (${primary.section}), ${primary.content}`,
    issueCategory: primary.category,
    urgency,
    estimatedCostRange: { minInr, maxInr },
    partsNeeded: primary.parts.map((p) => p.name),
    citations,
    safetyNote:
      urgency === 'HIGH' || urgency === 'CRITICAL'
        ? 'Turn off the main power/water supply before a technician inspects the unit.'
        : undefined,
  };
}
