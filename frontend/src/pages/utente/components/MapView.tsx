import React, { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Circle,
  Polyline,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { MezzoUI } from '../../../types/mezzo';
import type { PercorsoUI, Destinazione } from '../../../types/percorso';

// ── Icone veicoli ─────────────────────────────────────────────

const VEHICLE_CONFIG = {
  auto:    { color: '#3B82F6', emoji: '🚗' },
  bici:    { color: '#10B981', emoji: '🚲' },
  scooter: { color: '#F59E0B', emoji: '🛵' },
};

function createVehicleIcon(tipologia: keyof typeof VEHICLE_CONFIG, selected: boolean): L.DivIcon {
  const { color, emoji } = VEHICLE_CONFIG[tipologia];
  const size  = selected ? 46 : 36;
  const pulse = selected
    ? `box-shadow: 0 0 0 6px ${color}40, 0 2px 12px ${color}60;`
    : `box-shadow: 0 2px 8px rgba(0,0,0,0.25);`;

  return new L.DivIcon({
    html: `
      <div style="
        width:${size}px; height:${size}px;
        background:${color};
        border: 3px solid white;
        border-radius: 50%;
        display:flex; align-items:center; justify-content:center;
        font-size:${selected ? 20 : 15}px;
        transition: all 0.2s ease;
        ${pulse} cursor: pointer;
      ">${emoji}</div>
    `,
    className: '',
    iconSize:   [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

const USER_ICON = new L.DivIcon({
  html: `
    <div style="
      width:16px; height:16px;
      background:#4F46E5;
      border: 3px solid white;
      border-radius: 50%;
      box-shadow: 0 0 0 8px rgba(79,70,229,0.18), 0 2px 6px rgba(0,0,0,0.2);
    "></div>
  `,
  className: '',
  iconSize:   [16, 16],
  iconAnchor: [8, 8],
});

const DEST_ICON = new L.DivIcon({
  html: `
    <div style="font-size:28px; line-height:1; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">📍</div>
  `,
  className: '',
  iconSize:   [28, 36],
  iconAnchor: [14, 36],
});

// ── Converti coordinate OSRM [lon, lat] → Leaflet [lat, lon] ─

function osrmToLeaflet(coords: [number, number][]): [number, number][] {
  return coords.map(([lon, lat]) => [lat, lon]);
}

// ── Rientra la mappa quando cambia la posizione utente ────────

function MapRecenter({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lon], map.getZoom(), { animate: true });
  }, [lat, lon, map]);
  return null;
}

// ── Adatta la vista per includere tutti i mezzi (+ utente) ────

function FitToMezzi({ mezzi, userLat, userLon }: { mezzi: MezzoUI[]; userLat: number; userLon: number }) {
  const map = useMap();
  // Stringa-chiave per ricalcolare solo quando cambia l'insieme dei mezzi
  const key = mezzi.map(m => m.IDMezzo).join(',');
  useEffect(() => {
    if (!mezzi.length) return;
    const punti: [number, number][] = [
      [userLat, userLon],
      ...mezzi.map(m => [m.lat, m.lon] as [number, number]),
    ];
    const bounds = L.latLngBounds(punti);
    map.fitBounds(bounds.pad(0.2), { animate: true });
  }, [key, map]); // eslint-disable-line
  return null;
}

// ── Click sulla mappa per impostare destinazione ──────────────

function MapClickHandler({ onMapClick }: { onMapClick?: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// ── Stili polyline ────────────────────────────────────────────

const STILE_STANDARD   = { color: '#3B82F6', weight: 4, opacity: 0.7, dashArray: '8 6' };
const STILE_OTT_ATTIVO = { color: '#0D9488', weight: 5, opacity: 0.9 };
const STILE_OTT_INATTIVO = { color: '#0D9488', weight: 4, opacity: 0.4, dashArray: '4 4' };
const STILE_STD_INATTIVO = { color: '#3B82F6', weight: 3, opacity: 0.3, dashArray: '8 6' };

// ── Componente MapView ────────────────────────────────────────

interface Props {
  userLat:          number;
  userLon:          number;
  raggioKm:         number;
  mezzi:            MezzoUI[];
  selected:         MezzoUI | null;
  onSelect:         (m: MezzoUI) => void;
  // Routing
  destinazione?:    Destinazione | null;
  percorsoStd?:     PercorsoUI | null;
  percorsoOtt?:     PercorsoUI | null;
  routeSelezionata?: 'standard' | 'ottimizzato';
  onMapClick?:      (lat: number, lon: number) => void;
  mostraRaggio?:    boolean;   // default true: disegna il cerchio del raggio
  fitToMezzi?:      boolean;   // default false: adatta la vista a tutti i mezzi
}

export function MapView({
  userLat, userLon, raggioKm, mezzi, selected, onSelect,
  destinazione, percorsoStd, percorsoOtt, routeSelezionata,
  onMapClick, mostraRaggio = true, fitToMezzi = false,
}: Props) {
  return (
    <MapContainer
      center={[userLat, userLon]}
      zoom={15}
      zoomControl={false}
      className="h-full w-full"
      style={{ zIndex: 0 }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors'
        maxZoom={19}
      />

      {fitToMezzi
        ? <FitToMezzi mezzi={mezzi} userLat={userLat} userLon={userLon} />
        : <MapRecenter lat={userLat} lon={userLon} />}
      <MapClickHandler onMapClick={onMapClick} />

      {/* Raggio di ricerca mezzi */}
      {mostraRaggio && (
        <Circle
          center={[userLat, userLon]}
          radius={raggioKm * 1000}
          pathOptions={{
            color: '#0D9488', fillColor: '#0D9488',
            fillOpacity: 0.06, weight: 1.5, dashArray: '6 4',
          }}
        />
      )}

      {/* Posizione utente */}
      <Marker position={[userLat, userLon]} icon={USER_ICON} zIndexOffset={1000} />

      {/* Marcatori mezzi */}
      {mezzi.map(m => (
        <Marker
          key={m.IDMezzo}
          position={[m.lat, m.lon]}
          icon={createVehicleIcon(m.tipologia, selected?.IDMezzo === m.IDMezzo)}
          zIndexOffset={selected?.IDMezzo === m.IDMezzo ? 900 : 100}
          eventHandlers={{ click: () => onSelect(m) }}
        />
      ))}

      {/* ── Polyline percorsi (UC-5) ── */}

      {/* Percorso standard */}
      {percorsoStd && (
        <Polyline
          positions={osrmToLeaflet(percorsoStd.geometria.coordinates)}
          pathOptions={routeSelezionata === 'standard' ? STILE_STANDARD : STILE_STD_INATTIVO}
        />
      )}

      {/* Percorso ottimizzato */}
      {percorsoOtt && (
        <Polyline
          positions={osrmToLeaflet(percorsoOtt.geometria.coordinates)}
          pathOptions={routeSelezionata === 'ottimizzato' ? STILE_OTT_ATTIVO : STILE_OTT_INATTIVO}
        />
      )}

      {/* Marker destinazione */}
      {destinazione && (
        <Marker
          position={[destinazione.lat, destinazione.lon]}
          icon={DEST_ICON}
          zIndexOffset={950}
        />
      )}
    </MapContainer>
  );
}
