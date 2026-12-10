import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import db from '@/lib/db';
import {
  findNearbyTechnicians,
  haversineKm,
  USER_DEFAULT_LOCATION,
} from '@/lib/technicians';
import { IssueCategory, Technician } from '@/lib/types';

const RegisterTechSchema = z.object({
  name: z.string().trim().min(2),
  area: z.string().trim().min(2),
  lat: z.number(),
  lng: z.number(),
  visitFeeInr: z.number().int().min(50).max(5000),
  skills: z.array(z.string()).min(1),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get('lat') ?? USER_DEFAULT_LOCATION.lat);
  const lng = Number(searchParams.get('lng') ?? USER_DEFAULT_LOCATION.lng);
  const radiusKm = Number(searchParams.get('radiusKm') ?? 8);
  const categoryParam = searchParams.get('category') as IssueCategory | null;

  const safeLat = Number.isFinite(lat) ? lat : USER_DEFAULT_LOCATION.lat;
  const safeLng = Number.isFinite(lng) ? lng : USER_DEFAULT_LOCATION.lng;
  const safeRadius = Number.isFinite(radiusKm) ? radiusKm : 8;

  const dbRows = db.prepare('SELECT * FROM technicians').all() as {
    id: string;
    name: string;
    avatar: string;
    skills_json: string;
    rating: number;
    review_count: number;
    lat: number;
    lng: number;
    area: string;
    available: number;
    visit_fee_inr: number;
    verified: number;
  }[];

  const dbTechs: Technician[] = dbRows
    .map((r) => {
      const distanceKm = Number(
        haversineKm(safeLat, safeLng, r.lat, r.lng).toFixed(2)
      );
      const etaMinutes = Math.max(8, Math.round(distanceKm * 4.5 + 6));
      return {
        id: r.id,
        name: r.name,
        avatar: r.avatar,
        skills: JSON.parse(r.skills_json) as IssueCategory[],
        rating: r.rating,
        reviewCount: r.review_count,
        lat: r.lat,
        lng: r.lng,
        area: r.area,
        available: Boolean(r.available),
        visitFeeInr: r.visit_fee_inr,
        verified: Boolean(r.verified),
        distanceKm,
        etaMinutes,
      };
    })
    .filter((t) => {
      const withinRadius = (t.distanceKm ?? 999) <= safeRadius;
      const matchesCategory = categoryParam
        ? t.skills.includes(categoryParam)
        : true;
      return withinRadius && matchesCategory;
    });

  const seededTechs = findNearbyTechnicians({
    lat: safeLat,
    lng: safeLng,
    radiusKm: safeRadius,
    category: categoryParam || undefined,
  });

  const combined = [...dbTechs, ...seededTechs].sort(
    (a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0)
  );

  return NextResponse.json({ technicians: combined });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RegisterTechSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid technician registration data.' },
        { status: 400 }
      );
    }

    const { name, area, lat, lng, visitFeeInr, skills } = parsed.data;
    const id = `tech_db_${Date.now()}`;
    const avatar = name
      .split(/\s+/)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2);

    db.prepare(
      `INSERT INTO technicians (id, name, avatar, skills_json, lat, lng, area, visit_fee_inr, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      name,
      avatar || 'TX',
      JSON.stringify(skills),
      lat,
      lng,
      area,
      visitFeeInr,
      new Date().toISOString()
    );

    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json(
      { error: 'Failed to register technician.' },
      { status: 500 }
    );
  }
}
