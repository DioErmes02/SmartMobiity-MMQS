/**
 * UC-22 VisualizzaTransitiTratteStradali
 *
 * Mappa Leaflet con Polyline per ogni tratta stradale predefinita.
 * Colore = intensità transiti (verde → giallo → rosso).
 * Filtri: soglia minima transiti (step 4.1) + arco temporale (step 4.2).
 * IIN-3: auto-refresh ogni 30s.
 * IQ-2:  multilingua.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Polyline, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

const REFRESH_MS = 30_000;
const CENTER: [number, number] = [45.4727, 9.1960];

interface TrattaTransiti {
  IDTratta:    string;
  nome:        string;
  startLat:    number;
  startLon:    number;
  endLat:      number;
  endLon:      number;
  numTransiti: number;
}

// ── Calcola colore in base all'intensità ─────────────────────

function transitiColor(n: number, max: number): string {
  if (max === 0) return '#94A3B8';
  if (n <= 2) return '#10B981';         // verde – bassa (≤ 2 transiti)
  const ratio = n / max;
  if (ratio < 0.33) return '#10B981';  // verde – bassa
  if (ratio < 0.66) return '#F59E0B';  // giallo – media
  return '#EF4444';                     // rosso – alta
}

function transitiWeight(n: number, max: number): number {
  if (max === 0) return 4;
  return 4 + Math.round((n / max) * 6);
}

// ── Helpers date ─────────────────────────────────────────────

function isoToday(): string { return new Date().toISOString().slice(0, 10); }
function iso30DaysAgo(): string {
  const d = new Date(); d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

// ── Pagina principale ─────────────────────────────────────────

export function TrattePage() {
  const { t } = useI18n();

  const [dataInizio,  setDataInizio]  = useState(iso30DaysAgo());
  const [dataFine,    setDataFine]    = useState(isoToday());
  const [soglia,      setSoglia]      = useState(0);
  const [tratte,      setTratte]      = useState<TrattaTransiti[]>([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore,      setErrore]      = useState<string | null>(null);
  const [ultimoAgg,   setUltimoAgg]   = useState<Date | null>(null);

  const carica = useCallback(async () => {
    setErrore(null);
    try {
      const res = await apiClient.get<{ tratte: TrattaTransiti[] }>('/report/tratte', {
        params: { dataInizio, dataFine, soglia },
      });
      setTratte(res.data.tratte);
      setUltimoAgg(new Date());
    } catch {
      setErrore('Impossibile caricare le tratte. Riprova.');
    } finally {
      setCaricamento(false);
    }
  }, [dataInizio, dataFine, soglia]);

  useEffect(() => { setCaricamento(true); carica(); }, [carica]);

  // IIN-3: auto-refresh ogni 30s
  useEffect(() => {
    const id = setInterval(carica, REFRESH_MS);
    return () => clearInterval(id);
  }, [carica]);

  const maxTransiti = Math.max(...tratte.map(t => t.numTransiti), 1);
  const sogliaMax   = Math.max(maxTransiti, 10);

  // IQ-4: export CSV per sistemi software AP (UC-22)
  const handleExportCsv = () => {
    const token  = localStorage.getItem('sm_token');
    const params = new URLSearchParams({ dataInizio, dataFine, soglia: String(soglia) });
    fetch(`/api/report/tratte/export?${params}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const a  = document.createElement('a');
        a.href   = URL.createObjectURL(blob);
        a.download = `report-tratte-${dataInizio}_${dataFine}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
      });
  };

  return (
    <div className="flex flex-col h-full">

      {/* ── Header sezione ────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t.ap.tratte.titolo}</h2>
            <p className="text-sm text-slate-500 mt-0.5">{t.ap.tratte.sottotitolo}</p>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            {/* Filtro data – UC-22 step 4.2 */}
            <div className="flex items-end gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  {t.ap.tratte.dal}
                </label>
                <input
                  type="date"
                  value={dataInizio}
                  max={dataFine}
                  onChange={e => setDataInizio(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm
                             text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <span className="text-slate-400 text-sm pb-1.5">→</span>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  {t.ap.tratte.al}
                </label>
                <input
                  type="date"
                  value={dataFine}
                  min={dataInizio}
                  max={isoToday()}
                  onChange={e => setDataFine(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm
                             text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            {/* Soglia – UC-22 step 4.1 */}
            <div className="min-w-[180px]">
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t.ap.tratte.soglia}: <span className="text-brand-600 font-bold">{soglia}</span>
              </label>
              <input
                type="range"
                min={0}
                max={sogliaMax}
                value={soglia}
                onChange={e => setSoglia(Number(e.target.value))}
                className="w-full h-1.5 rounded-full accent-brand-600"
              />
            </div>

            {/* Shortcut + timestamp */}
            <div className="flex flex-col gap-1">
              <button
                onClick={() => { setDataInizio(iso30DaysAgo()); setDataFine(isoToday()); setSoglia(0); }}
                className="h-9 px-3 rounded-lg text-xs font-semibold text-slate-500
                           border border-slate-200 hover:bg-slate-100 transition-colors"
              >
                {t.ap.tratte.ultimi30}
              </button>
              {ultimoAgg && (
                <span className="text-[10px] text-slate-400 text-center">
                  {ultimoAgg.toLocaleTimeString()}
                </span>
              )}
            </div>

            {/* IQ-4: pulsante export CSV – a destra dopo "Ultimi 30 giorni" */}
            <button
              onClick={handleExportCsv}
              disabled={!tratte.length}
              className="h-9 shrink-0 flex items-center gap-2 px-3 rounded-lg border border-slate-200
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
        </div>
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
              <svg className="w-6 h-6 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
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
              {tratte.map(tratta => {
                const color  = transitiColor(tratta.numTransiti, maxTransiti);
                const weight = transitiWeight(tratta.numTransiti, maxTransiti);
                return (
                  <Polyline
                    key={tratta.IDTratta}
                    positions={[
                      [tratta.startLat, tratta.startLon],
                      [tratta.endLat,   tratta.endLon],
                    ]}
                    pathOptions={{ color, weight, opacity: 0.85 }}
                  >
                    <Popup>
                      <div className="text-sm font-semibold">{tratta.nome}</div>
                      <div
                        className="text-xs font-bold mt-1"
                        style={{ color }}
                      >
                        {t.ap.tratte.transiti(tratta.numTransiti)}
                      </div>
                    </Popup>
                  </Polyline>
                );
              })}

              {/* Legenda intensità */}
              <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm
                              rounded-2xl shadow-lg border border-slate-200/80 px-4 py-3 pointer-events-none">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                  {t.ap.tratte.legenda}
                </p>
                {[
                  { color: '#10B981', label: t.ap.tratte.bassa },
                  { color: '#F59E0B', label: t.ap.tratte.media },
                  { color: '#EF4444', label: t.ap.tratte.alta  },
                ].map(item => (
                  <div key={item.color} className="flex items-center gap-2 mb-1.5">
                    <div className="w-8 h-2 rounded-full" style={{ background: item.color }} />
                    <span className="text-xs text-slate-600">{item.label}</span>
                  </div>
                ))}
              </div>
            </MapContainer>
          )}
        </div>

        {/* Lista tratte laterale */}
        <div className="w-72 shrink-0 bg-white border-l border-slate-200 overflow-y-auto">
          <div className="p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
              {tratte.length} tratte · soglia ≥ {soglia}
            </p>
            <div className="space-y-2">
              {tratte.length === 0 && !caricamento && (
                <p className="text-sm text-slate-400 text-center py-4">{t.ap.tratte.nessunDato}</p>
              )}
              {[...tratte]
                .sort((a, b) => b.numTransiti - a.numTransiti)
                .map(tratta => {
                  const color = transitiColor(tratta.numTransiti, maxTransiti);
                  return (
                    <div
                      key={tratta.IDTratta}
                      className="flex items-center justify-between px-3 py-2.5 rounded-xl
                                 bg-slate-50 border border-slate-100"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />
                        <p className="text-sm font-medium text-slate-800 truncate">{tratta.nome}</p>
                      </div>
                      <span className="text-sm font-bold shrink-0 ml-2" style={{ color }}>
                        {tratta.numTransiti}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
