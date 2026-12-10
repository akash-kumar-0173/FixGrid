import { IssueCategory, Technician } from './types';

export const USER_DEFAULT_LOCATION = {
  lat: 12.9352,
  lng: 77.6245,
  label: 'Koramangala 4th Block, Bengaluru',
};

export const TECHNICIANS: Technician[] = [
  {
    id: 'tech-1',
    name: 'Rajesh Kumar',
    avatar: 'RK',
    skills: ['Washing Machine', 'Dishwasher'],
    rating: 4.9,
    reviewCount: 142,
    lat: 12.9385,
    lng: 77.6291,
    area: 'Koramangala',
    available: true,
    visitFeeInr: 249,
    verified: true,
  },
  {
    id: 'tech-2',
    name: 'Arun Sharma',
    avatar: 'AS',
    skills: ['Air Conditioner', 'Refrigerator'],
    rating: 4.8,
    reviewCount: 98,
    lat: 12.9279,
    lng: 77.6271,
    area: 'HSR Sector 2',
    available: true,
    visitFeeInr: 299,
    verified: true,
  },
  {
    id: 'tech-3',
    name: 'Vikram Nair',
    avatar: 'VN',
    skills: ['Air Conditioner', 'Washing Machine', 'Refrigerator'],
    rating: 4.7,
    reviewCount: 215,
    lat: 12.9716,
    lng: 77.6412,
    area: 'Indiranagar',
    available: true,
    visitFeeInr: 299,
    verified: true,
  },
  {
    id: 'tech-4',
    name: 'Suresh Gowda',
    avatar: 'SG',
    skills: ['Two-Wheeler'],
    rating: 4.9,
    reviewCount: 76,
    lat: 12.9141,
    lng: 77.6101,
    area: 'BTM Layout',
    available: true,
    visitFeeInr: 199,
    verified: true,
  },
  {
    id: 'tech-5',
    name: 'Imran Pasha',
    avatar: 'IP',
    skills: ['Dishwasher', 'Washing Machine', 'Refrigerator'],
    rating: 4.6,
    reviewCount: 64,
    lat: 12.925,
    lng: 77.5938,
    area: 'Jayanagar',
    available: false,
    visitFeeInr: 249,
    verified: true,
  },
];

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const LOCAL_OFFSETS = [
  { dLat: 0.006, dLng: 0.008 },
  { dLat: -0.009, dLng: 0.005 },
  { dLat: 0.014, dLng: -0.011 },
  { dLat: -0.018, dLng: -0.007 },
  { dLat: 0.022, dLng: 0.015 },
];

export function findNearbyTechnicians(params: {
  lat: number;
  lng: number;
  radiusKm: number;
  category?: IssueCategory;
}): Technician[] {
  const isNearDefault =
    haversineKm(
      params.lat,
      params.lng,
      USER_DEFAULT_LOCATION.lat,
      USER_DEFAULT_LOCATION.lng
    ) < 50;

  return TECHNICIANS.map((tech, idx) => {
    const offset = LOCAL_OFFSETS[idx % LOCAL_OFFSETS.length];
    const lat = isNearDefault ? tech.lat : params.lat + offset.dLat;
    const lng = isNearDefault ? tech.lng : params.lng + offset.dLng;
    const area = isNearDefault ? tech.area : 'Nearby';

    const distanceKm = Number(
      haversineKm(params.lat, params.lng, lat, lng).toFixed(2)
    );
    const etaMinutes = Math.max(8, Math.round(distanceKm * 4.5 + 6));
    return { ...tech, lat, lng, area, distanceKm, etaMinutes };
  })
    .filter((tech) => {
      const withinRadius = (tech.distanceKm ?? 999) <= params.radiusKm;
      const matchesCategory = params.category
        ? tech.skills.includes(params.category)
        : true;
      return withinRadius && matchesCategory;
    })
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
}
