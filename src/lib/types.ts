export type IssueCategory =
  | 'Washing Machine'
  | 'Air Conditioner'
  | 'Refrigerator'
  | 'Dishwasher'
  | 'Two-Wheeler';

export type UrgencyLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ManualChunk {
  id: string;
  brand: string;
  model: string;
  category: IssueCategory;
  section: string;
  errorCode?: string;
  content: string;
  parts: { name: string; partCostInr: number; laborCostInr: number }[];
}

export interface DiagnosisResult {
  summary: string;
  issueCategory: IssueCategory;
  urgency: UrgencyLevel;
  estimatedCostRange: { minInr: number; maxInr: number };
  partsNeeded: string[];
  citations: {
    id: string;
    brand: string;
    model: string;
    section: string;
    snippet: string;
    score: number;
  }[];
  safetyNote?: string;
}

export interface Technician {
  id: string;
  name: string;
  avatar: string;
  skills: IssueCategory[];
  rating: number;
  reviewCount: number;
  lat: number;
  lng: number;
  area: string;
  available: boolean;
  visitFeeInr: number;
  verified: boolean;
  distanceKm?: number;
  etaMinutes?: number;
}

export type EscrowStatus =
  | 'NONE'
  | 'QUOTED'
  | 'ESCROW_LOCKED'
  | 'OTP_VERIFIED_RELEASED';

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'technician' | 'system';
  text: string;
  timestamp: string;
  imageUrl?: string;
  quote?: {
    visitFeeInr: number;
    partsAndLaborInr: number;
    totalInr: number;
    note: string;
  };
}
