'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Technician } from '@/lib/types';

interface TechnicianMapProps {
  center: { lat: number; lng: number; label: string };
  radiusKm: number;
  technicians: Technician[];
  selectedTechId: string | null;
  onSelectTech: (tech: Technician) => void;
}

export default function TechnicianMap({
  center,
  radiusKm,
  technicians,
  selectedTechId,
  onSelectTech,
}: TechnicianMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [center.lat, center.lng]);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    map.setView([center.lat, center.lng], map.getZoom());
    layerGroup.clearLayers();

    // User location pin
    const userIcon = L.divIcon({
      className: 'custom-user-pin',
      html: `<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(37,99,235,0.5);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    L.marker([center.lat, center.lng], { icon: userIcon })
      .bindPopup(`<strong>Your Location</strong><br/>${center.label}`)
      .addTo(layerGroup);

    // Search radius circle
    L.circle([center.lat, center.lng], {
      radius: radiusKm * 1000,
      color: '#3b82f6',
      fillColor: '#3b82f6',
      fillOpacity: 0.08,
      weight: 1.5,
      dashArray: '6 6',
    }).addTo(layerGroup);

    // Technician markers
    technicians.forEach((tech) => {
      const isSelected = tech.id === selectedTechId;
      const bg = isSelected
        ? '#10b981'
        : tech.available
        ? '#0f172a'
        : '#64748b';
      const techIcon = L.divIcon({
        className: 'custom-tech-pin',
        html: `<div style="padding:4px 8px;border-radius:9999px;background:${bg};color:#fff;font-size:11px;font-weight:700;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);white-space:nowrap;">${tech.avatar} · ★${tech.rating}</div>`,
        iconSize: [64, 26],
        iconAnchor: [32, 13],
      });

      const marker = L.marker([tech.lat, tech.lng], { icon: techIcon }).addTo(
        layerGroup
      );
      marker.on('click', () => onSelectTech(tech));
      marker.bindTooltip(
        `${tech.name} (${tech.area}) • ${tech.distanceKm ?? '?'} km`,
        { direction: 'top' }
      );
    });
  }, [center, radiusKm, technicians, selectedTechId, onSelectTech]);

  return (
    <div
      ref={containerRef}
      className="h-[340px] w-full rounded-xl border border-slate-200 overflow-hidden z-0"
    />
  );
}
