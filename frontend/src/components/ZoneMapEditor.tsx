/**
 * ZoneMapEditor – componente condiviso per UC-23 DefinisciZone.
 *
 * Mostra le zone esistenti su mappa Leaflet e permette di disegnare
 * un nuovo poligono cliccando i vertici.
 * Colori: designata = teal, critica = rosso.
 */

import React, { useState, useCallback } from 'react';
import {
  MapContainer, TileLayer, Polygon, Popup, useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const CENTER: [number, number] = [45.4654, 9.1866];

export interface ZonaDisplay {
  IDZona: string;
  nome:   string;
  tipo:   'critica' | 'designata';
  // WKT: "POLYGON((lon lat, lon lat, ...))"
  coordinateWkt: string;
}

interface ZoneMapEditorProps {
  zone:          ZonaDisplay[];
  tipoNuova:     'critica' | 'designata';
  onSalva:       (nome: string, coordinate: [number, number][]) => Promise<void>;
  labelDisegna:  string;
  labelSalva:    string;
  labelAnnulla:  string;
  labelNome:     string;
  labelNomePh:   string;
  labelVertici:  string;
  labelSovrapposta: string;
  labelConteggio: string;   // es. "zone critiche" / "zone designate"
  errore:        string | null;
  salvando:      boolean;
}

// ── Parsing WKT → vertici Leaflet [[lat,lon],...] ────────────
function parseWkt(wkt: string): [number, number][] {
  const match = wkt.match(/POLYGON\(\((.+?)\)\)/);
  if (!match) return [];
  return match[1].split(',').map(pair => {
    const [lonStr, latStr] = pair.trim().split(' ');
    return [parseFloat(latStr), parseFloat(lonStr)];
  });
}

// ── Listener click mappa per aggiunta vertici ────────────────
function DrawHandler({
  attivo,
  onVertice,
}: {
  attivo:     boolean;
  onVertice:  (latlng: L.LatLng) => void;
}) {
  useMapEvents({
    click(e) {
      if (attivo) onVertice(e.latlng);
    },
  });
  return null;
}

export function ZoneMapEditor({
  zone,
  tipoNuova,
  onSalva,
  labelDisegna,
  labelSalva,
  labelAnnulla,
  labelNome,
  labelNomePh,
  labelVertici,
  labelSovrapposta,
  labelConteggio,
  errore,
  salvando,
}: ZoneMapEditorProps) {
  const [disegno, setDisegno]   = useState(false);
  const [vertici, setVertici]   = useState<[number, number][]>([]);
  const [nome,    setNome]      = useState('');
  const [fase,    setFase]      = useState<'draw' | 'confirm'>('draw');

  const coloreNuova = tipoNuova === 'critica' ? '#EF4444' : '#0D9488';

  const aggiungiVertice = useCallback((latlng: L.LatLng) => {
    setVertici(prev => [...prev, [latlng.lat, latlng.lng]]);
  }, []);

  const annullaDisegno = () => {
    setDisegno(false);
    setVertici([]);
    setNome('');
    setFase('draw');
  };

  const handleSalva = async () => {
    if (!nome.trim() || vertici.length < 3) return;
    await onSalva(nome.trim(), vertici);
    annullaDisegno();
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">

      {/* ── Toolbar ──────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center gap-3 shrink-0 flex-wrap">
        {!disegno ? (
          <button
            onClick={() => { setDisegno(true); setFase('draw'); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white
                       text-sm font-semibold hover:bg-brand-700 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            {labelDisegna}
          </button>
        ) : (
          <div className="flex items-center gap-3 flex-wrap">
            {/* istruzioni */}
            {fase === 'draw' && (
              <span className="text-sm text-slate-600">
                {labelVertici} ({vertici.length} vertici)
              </span>
            )}

            {/* nome zona */}
            {fase === 'confirm' && (
              <input
                type="text"
                value={nome}
                onChange={e => setNome(e.target.value)}
                placeholder={labelNomePh}
                className="h-9 px-3 rounded-xl border border-slate-200 text-sm
                           focus:outline-none focus:ring-2 focus:ring-brand-500 w-48"
              />
            )}

            {fase === 'draw' && vertici.length >= 3 && (
              <button
                onClick={() => setFase('confirm')}
                className="h-9 px-4 rounded-xl bg-brand-600 text-white text-sm font-semibold
                           hover:bg-brand-700 transition-colors"
              >
                {labelNome} →
              </button>
            )}

            {fase === 'confirm' && (
              <button
                onClick={handleSalva}
                disabled={salvando || !nome.trim()}
                className="h-9 px-4 rounded-xl bg-brand-600 text-white text-sm font-semibold
                           hover:bg-brand-700 disabled:opacity-50 transition-colors flex items-center gap-2"
              >
                {salvando && (
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                )}
                {labelSalva}
              </button>
            )}

            <button
              onClick={annullaDisegno}
              className="h-9 px-4 rounded-xl border border-slate-200 text-sm font-semibold
                         text-slate-600 hover:bg-slate-50 transition-colors"
            >
              {labelAnnulla}
            </button>
          </div>
        )}

        {/* Badge zone esistenti del tipo gestito in questa sezione */}
        <span className="ml-auto text-xs font-medium text-slate-400">
          {zone.filter(z => z.tipo === tipoNuova).length} {labelConteggio}
        </span>
      </div>

      {/* Errore sovrapposizione */}
      {errore && (
        <div className="mx-6 mt-3 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {errore === 'ZONA_SOVRAPPOSTA' ? labelSovrapposta : errore}
        </div>
      )}

      {/* ── Mappa ─────────────────────────────────────────────── */}
      <div className="flex-1 relative">
        <MapContainer
          center={CENTER}
          zoom={13}
          style={{ height: '100%', width: '100%' }}
          zoomControl
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />

          <DrawHandler attivo={disegno && fase === 'draw'} onVertice={aggiungiVertice} />

          {/* Zone esistenti */}
          {zone.map(z => {
            const positions = parseWkt(z.coordinateWkt);
            if (!positions.length) return null;
            const color = z.tipo === 'critica' ? '#EF4444' : '#0D9488';
            return (
              <Polygon
                key={z.IDZona}
                positions={positions}
                pathOptions={{ color, fillColor: color, fillOpacity: 0.15, weight: 2 }}
              >
                <Popup>
                  <p className="font-semibold text-sm">{z.nome}</p>
                  <p className="text-xs text-slate-500 mt-0.5 capitalize">{z.tipo}</p>
                </Popup>
              </Polygon>
            );
          })}

          {/* Poligono in costruzione */}
          {disegno && vertici.length >= 2 && (
            <Polygon
              positions={vertici}
              pathOptions={{
                color:       coloreNuova,
                fillColor:   coloreNuova,
                fillOpacity: 0.25,
                weight:      2,
                dashArray:   '6 4',
              }}
            />
          )}
        </MapContainer>

        {/* Legenda */}
        <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm
                        rounded-2xl shadow-lg border border-slate-200/80 px-4 py-3 pointer-events-none">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Legenda</p>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-4 h-3 rounded-sm bg-[#0D9488] opacity-80" />
              <span className="text-xs text-slate-600">Zona designata</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-3 rounded-sm bg-[#EF4444] opacity-80" />
              <span className="text-xs text-slate-600">Zona critica</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
