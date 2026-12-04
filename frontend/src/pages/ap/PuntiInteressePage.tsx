/**
 * UC-21 VisualizzaPuntiInteresseStrategico
 *
 * Mappa Leaflet con marker per ciascun punto di interesse strategico
 * (stazioni, università, piazze, ospedali, metro).
 * IQ-2: multilingua.
 */

import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

const CENTER: [number, number] = [45.4654, 9.1866];

interface PuntoInteresse {
  IDPunto: string;
  nome:    string;
  tipo:    string;
  lat:     number;
  lon:     number;
}

// ── Configurazione icone per tipo ─────────────────────────────

const TIPO_EMOJI: Record<string, string> = {
  stazione:   '🚉',
  metro:      '🚇',
  università: '🎓',
  piazza:     '⛲',
  ospedale:   '🏥',
  altro:      '📍',
};

const TIPO_COLOR: Record<string, string> = {
  stazione:   '#3B82F6',
  metro:      '#8B5CF6',
  università: '#10B981',
  piazza:     '#F59E0B',
  ospedale:   '#EF4444',
  altro:      '#6B7280',
};

function makePOIIcon(tipo: string): L.DivIcon {
  const color = TIPO_COLOR[tipo] ?? '#6B7280';
  const emoji = TIPO_EMOJI[tipo] ?? '📍';
  return L.divIcon({
    className: '',
    iconSize:  [36, 36],
    iconAnchor:[18, 36],
    popupAnchor:[0, -38],
    html: `<div style="
      width:36px;height:36px;
      background:${color};
      border:3px solid white;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      box-shadow:0 2px 8px rgba(0,0,0,0.25);
      display:flex;align-items:center;justify-content:center;
    ">
      <span style="transform:rotate(45deg);font-size:16px;line-height:1">${emoji}</span>
    </div>`,
  });
}

// Centra la mappa sui POI dopo il fetch
function MapFitter({ punti }: { punti: PuntoInteresse[] }) {
  const map = useMap();
  useEffect(() => {
    if (!punti.length) return;
    const bounds = L.latLngBounds(punti.map(p => [p.lat, p.lon] as [number, number]));
    map.fitBounds(bounds.pad(0.15));
  }, [punti, map]);
  return null;
}

// ── Legenda tipi ─────────────────────────────────────────────

function Legenda({ tipiPresenti, t }: { tipiPresenti: string[]; t: { tipi: Record<string, string> } }) {
  return (
    <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm
                    rounded-2xl shadow-lg border border-slate-200/80 px-4 py-3">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Legenda</p>
      <div className="space-y-1.5">
        {tipiPresenti.map(tipo => (
          <div key={tipo} className="flex items-center gap-2">
            <span className="text-base">{TIPO_EMOJI[tipo] ?? '📍'}</span>
            <div className="w-2 h-2 rounded-full shrink-0" style={{ background: TIPO_COLOR[tipo] }} />
            <span className="text-xs text-slate-700">
              {t.tipi[tipo] ?? tipo}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Pagina principale ─────────────────────────────────────────

export function PuntiInteressePage() {
  const { t } = useI18n();
  const [punti,      setPunti]      = useState<PuntoInteresse[]>([]);
  const [caricamento,setCaricamento] = useState(true);
  const [errore,     setErrore]     = useState<string | null>(null);

  useEffect(() => {
    apiClient.get<{ punti: PuntoInteresse[] }>('/report/punti-interesse')
      .then(r => { setPunti(r.data.punti); setCaricamento(false); })
      .catch(() => { setErrore('Impossibile caricare i punti di interesse.'); setCaricamento(false); });
  }, []);

  const tipiPresenti = [...new Set(punti.map(p => p.tipo))].sort();
  const puntiFiltrati = punti;

  // IQ-4: export CSV per sistemi software AP (UC-21)
  const handleExportCsv = () => {
    const token = localStorage.getItem('sm_token');
    fetch('/api/report/punti-interesse/export', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const a  = document.createElement('a');
        a.href   = URL.createObjectURL(blob);
        a.download = `report-punti-interesse-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
      });
  };

  return (
    <div className="flex flex-col h-full">

      {/* ── Header sezione ────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-4
                      flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.ap.punti.titolo}</h2>
          <p className="text-sm text-slate-500 mt-0.5">{t.ap.punti.sottotitolo}</p>
        </div>

        {/* IQ-4: pulsante export CSV */}
        <button
          onClick={handleExportCsv}
          disabled={!punti.length}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200
                     bg-white text-slate-600 text-xs font-semibold hover:border-brand-300
                     hover:text-brand-700 hover:bg-brand-50 transition-colors disabled:opacity-40"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd"
              d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
              clipRule="evenodd" />
          </svg>
          {t.ap.esportaCsv}
        </button>
      </div>

      {/* ── Corpo: mappa + lista ─────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Mappa */}
        <div className="flex-1 relative">
          {errore ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-sm text-red-600">{errore}</p>
            </div>
          ) : caricamento ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex items-center gap-3 text-slate-500">
                <svg className="w-5 h-5 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Caricamento…
              </div>
            </div>
          ) : (
            <MapContainer
              center={CENTER}
              zoom={13}
              style={{ height: '100%', width: '100%' }}
              zoomControl={false}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              {puntiFiltrati.map(punto => (
                <Marker
                  key={punto.IDPunto}
                  position={[punto.lat, punto.lon]}
                  icon={makePOIIcon(punto.tipo)}
                >
                  <Popup>
                    <div className="text-sm font-semibold">{punto.nome}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {TIPO_EMOJI[punto.tipo]} {t.ap.punti.tipi[punto.tipo as keyof typeof t.ap.punti.tipi] ?? punto.tipo}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      {punto.lat.toFixed(4)}, {punto.lon.toFixed(4)}
                    </div>
                  </Popup>
                </Marker>
              ))}
              <MapFitter punti={puntiFiltrati} />
              <Legenda tipiPresenti={tipiPresenti} t={t.ap.punti} />
            </MapContainer>
          )}
        </div>

        {/* Lista laterale */}
        <div className="w-72 shrink-0 bg-white border-l border-slate-200 overflow-y-auto">
          <div className="p-4 space-y-2">
            {puntiFiltrati.length === 0 && !caricamento && (
              <p className="text-sm text-slate-400 text-center py-4">{t.ap.punti.nessunDato}</p>
            )}
            {puntiFiltrati.map(punto => (
              <div
                key={punto.IDPunto}
                className="flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50
                           border border-transparent hover:border-slate-200 transition-colors"
              >
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0"
                  style={{ background: TIPO_COLOR[punto.tipo] + '20' }}
                >
                  {TIPO_EMOJI[punto.tipo]}
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-800 leading-snug">{punto.nome}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {t.ap.punti.tipi[punto.tipo as keyof typeof t.ap.punti.tipi] ?? punto.tipo}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
