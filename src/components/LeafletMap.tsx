import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Landmark, Ticket } from '../types';

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
  tickets?: Ticket[];
  landmarks?: Landmark[];
  pinPosition?: [number, number] | null;
  onPinChange?: (lat: number, lng: number) => void;
  onSelectTicket?: (ticketId: string) => void;
  onMeTooTicket?: (ticketId: string) => void;
  showLandmarks?: boolean;
}

const PRIORITY_COLORS: Record<string, string> = {
  P1: '#dc2626',
  P2: '#ea580c',
  P3: '#d97706',
  P4: '#16a34a',
};

export const LeafletMap: React.FC<LeafletMapProps> = ({
  center = [12.965, 77.62],
  zoom = 12,
  heightClass = 'h-72',
  tickets = [],
  landmarks = [],
  pinPosition,
  onPinChange,
  onSelectTicket,
  onMeTooTicket,
  showLandmarks = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Handle click-to-pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onPinChange) return;

    const handler = (e: L.LeafletMouseEvent) => {
      onPinChange(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
    };
    map.on('click', handler);
    return () => {
      map.off('click', handler);
    };
  }, [onPinChange]);

  // Recenter when pinPosition or center explicitly changes
  useEffect(() => {
    if (!mapRef.current) return;
    if (pinPosition) {
      mapRef.current.setView(pinPosition, Math.max(mapRef.current.getZoom(), 15), {
        animate: true,
      });
    }
  }, [pinPosition?.[0], pinPosition?.[1]]);

  // Render markers
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (showLandmarks) {
      for (const lm of landmarks) {
        const isSchool = lm.type === 'school';
        const icon = L.divIcon({
          className: 'custom-landmark-icon',
          html: `<div style="background:${isSchool ? '#7c3aed' : '#e11d48'};color:white;width:24px;height:24px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${isSchool ? '🏫' : '🏥'}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
        L.marker([lm.lat, lm.lng], { icon })
          .bindPopup(
            `<div style="font-family:Inter,sans-serif;font-size:12px;">
              <strong>${lm.name}</strong><br/>
              <span style="color:#64748b;text-transform:capitalize;">${lm.type}</span>
            </div>`
          )
          .addTo(group);
      }
    }

    for (const t of tickets) {
      const color = PRIORITY_COLORS[t.priority.band] ?? '#2563eb';
      const size = t.reporters.length > 10 ? 28 : 20;
      const icon = L.divIcon({
        className: 'custom-ticket-icon',
        html: `<div style="background:${color};color:white;width:${size}px;height:${size}px;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;border:2.5px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.35);">${t.reporters.length > 1 ? t.reporters.length : ''}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([t.lat, t.lng], { icon });

      const popupEl = document.createElement('div');
      popupEl.style.fontFamily = 'Inter, sans-serif';
      popupEl.style.minWidth = '200px';
      popupEl.innerHTML = `
        <div style="font-size:11px;font-weight:700;color:${color};margin-bottom:2px;">${t.code} • ${t.priority.band} (${t.priority.total}/100)</div>
        <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">${t.title}</div>
        <div style="font-size:11px;color:#475569;margin-bottom:8px;">${t.category} • ${t.reporters.length} citizen(s) • ${t.status}</div>
        <div style="display:flex;gap:6px;">
          ${onSelectTicket ? `<button id="open-${t.id}" style="background:#1d4ed8;color:white;border:none;border-radius:6px;padding:4px 10px;font-size:11px;font-weight:600;cursor:pointer;">View</button>` : ''}
          ${onMeTooTicket && t.status !== 'Closed' ? `<button id="metoo-${t.id}" style="background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;border-radius:6px;padding:4px 10px;font-size:11px;font-weight:600;cursor:pointer;">Me too (+1)</button>` : ''}
        </div>
      `;

      marker.bindPopup(popupEl);
      marker.on('popupopen', () => {
        const openBtn = popupEl.querySelector(`#open-${t.id}`);
        if (openBtn && onSelectTicket) {
          openBtn.addEventListener('click', () => onSelectTicket(t.id));
        }
        const meTooBtn = popupEl.querySelector(`#metoo-${t.id}`);
        if (meTooBtn && onMeTooTicket) {
          meTooBtn.addEventListener('click', () => {
            onMeTooTicket(t.id);
            marker.closePopup();
          });
        }
      });

      marker.addTo(group);
    }

    if (pinPosition) {
      const pinIcon = L.divIcon({
        className: 'custom-pin-icon',
        html: `<div style="background:#1d4ed8;color:white;width:30px;height:30px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 3px 10px rgba(0,0,0,0.4);"><div style="width:8px;height:8px;background:white;border-radius:9999px;"></div></div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 30],
      });
      L.marker(pinPosition, { icon: pinIcon })
        .bindPopup('<strong>Selected Complaint Location</strong>')
        .addTo(group);
    }
  }, [tickets, landmarks, pinPosition, showLandmarks, onSelectTicket, onMeTooTicket]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100`}
    />
  );
};
