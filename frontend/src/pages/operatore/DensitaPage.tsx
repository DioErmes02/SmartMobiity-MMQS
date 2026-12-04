/**
 * UC-15 VerificaDensitaMezzi – area Operatore
 *
 * Mappa Leaflet con poligoni delle zone colorati per densità di mezzi.
 * Slider soglia minima: le zone sotto soglia vengono evidenziate in rosso.
 * IIN-3: auto-refresh ogni 30s.
 * IQ-2: multilingua.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Polygon, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

const REFRESH_MS = 30_000;
const CENTER: [number, number] = [45.4654, 9.1866];

interface DensitaZona {
  IDZona:         string;
  nome:           string;
  tipo:           string;
  coordinateWkt:  string;
  numMezzi:       number;
  numDisponibili: number;
}

function parseWkt(wkt: string): [number, number][] {
  const match = wkt.match(/POLYGON\(\((.+?)\)\)/);
  if (!match) return [];
  return match[1].split(',').map(pair => {
    const [lonStr, latStr] = pair.trim().split(' ');
    return [parseFloat(latStr), parseFloat(lonStr)];
  });
}

function densityColor(n: number, soglia: number): string {
  if (n === 0)        return '#EF4444';   // vuota – rosso
  if (n < soglia)     return '#F59E0B';   // sotto soglia – giallo
  return '#10B981';                        // sopra soglia – verde
}

function densityOpacity(n: number, max: number): number {
  if (max === 0) return 0.15;
  return 0.12 + (n / max) * 0.28;
}

export function DensitaPage() {
  const { t } = useI18n();

  const [zone,       setZone]       = useState<DensitaZona[]>([]);
  const [soglia,     setSoglia]     = useState(0);
  const [caricamento,setCaricamento]= useState(true);
  const [ultimoAgg,  setUltimoAgg]  = useState<Date | null>(null);

  const carica = useCallback(async () => {
    try {
      const r = await apiClient.get<{ zone: DensitaZona[] }>('/densita');
      setZone(r.data.zone);
      setUltimoAgg(new Date());
    } catch {
      // silent – non blocca la UI
    } finally {
      setCaricamento(false);
    }
  }, []);

  useEffect(() => { carica(); }, [carica]);
  useEffect(() => {
    const id = setInterval(carica, REFRESH_MS);
    return () => clearInterval(id);
  }, [carica]);

  const maxMezzi  = Math.max(...zone.map(z => z.numMezzi), 1);
  const sogliaMax = Math.max(maxMezzi + 2, 10);

  const sottoSoglia = zone.filter(z => z.numMezzi < soglia);
  const sopra       = zone.filter(z => z.numMezzi >= soglia);

  // UC-15 step 3.2/3.3: con soglia configurata (> 0) mostra SOLO le zone
  // al di sotto della soglia; con soglia 0 mostra tutte le zone (step 2).
  const zoneVisibili = soglia > 0 ? sottoSoglia : zone;

  return (
    <div className="flex flex-col h-full">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t.densita.titolo}</h2>
            <p className="text-sm text-slate-500 mt-0.5">{t.densita.sottotitolo}</p>
          </div>

          <div className="flex flex-wrap items-end gap-6">
            {/* Slider soglia – UC-15 step 3.1 */}
            <div className="min-w-[200px]">
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t.densita.soglia}:{' '}
                <span className="text-brand-600 font-bold">{soglia}</span>{' '}
                <span className="font-normal text-slate-400">{t.densita.mezziMinimi}</span>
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

            {/* KPI chips */}
            <div className="flex gap-3 flex-wrap">
              <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-100 text-center min-w-[80px]">
                <p className="text-xl font-bold text-amber-600">{sottoSoglia.length}</p>
                <p className="text-[10px] text-amber-500 font-medium mt-0.5">{t.densita.sottoSoglia}</p>
              </div>
              <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-100 text-center min-w-[80px]">
                <p className="text-xl font-bold text-emerald-600">{sopra.length}</p>
                <p className="text-[10px] text-emerald-400 font-medium mt-0.5">{t.densita.sopraSoglia}</p>
              </div>
              {ultimoAgg && (
                <div className="self-end text-[10px] text-slate-400">
                  ↻ {ultimoAgg.toLocaleTimeString()}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Corpo: mappa + lista ─────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Mappa */}
        <div className="flex-1 relative">
          {caricamento ? (
            <div className="flex items-center justify-center h-full">
              <svg className="w-6 h-6 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : (
            <MapContainer center={CENTER} zoom={13} style={{ height: '100%', width: '100%' }} zoomControl>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              {zoneVisibili.map(z => {
                const positions = parseWkt(z.coordinateWkt);
                if (!positions.length) return null;
                const color   = densityColor(z.numMezzi, soglia);
                const opacity = densityOpacity(z.numMezzi, maxMezzi);
                return (
                  <Polygon
                    key={z.IDZona}
                    positions={positions}
                    pathOptions={{ color, fillColor: color, fillOpacity: opacity, weight: 2 }}
                  >
                    <Popup>
                      <p className="font-semibold text-sm">{z.nome}</p>
                      <p className="text-xs capitalize text-slate-500 mt-0.5">{z.tipo}</p>
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-xs text-slate-500">{t.densita.totMezzi}</span>
                          <span className="text-sm font-bold" style={{ color }}>{z.numMezzi}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-xs text-slate-500">{t.densita.disponibili}</span>
                          <span className="text-sm font-semibold text-emerald-600">{z.numDisponibili}</span>
                        </div>
                      </div>
                    </Popup>
                  </Polygon>
                );
              })}

              {/* Legenda */}
              <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm
                              rounded-2xl shadow-lg border border-slate-200/80 px-4 py-3 pointer-events-none">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                  {t.densita.legenda}
                </p>
                {[
                  { color: '#EF4444', label: t.densita.vuota     },
                  { color: '#F59E0B', label: t.densita.scarsaDens},
                  { color: '#10B981', label: t.densita.adeguata  },
                ].map(item => (
                  <div key={item.color} className="flex items-center gap-2 mb-1.5">
                    <div className="w-4 h-3 rounded-sm" style={{ background: item.color, opacity: 0.8 }} />
                    <span className="text-xs text-slate-600">{item.label}</span>
                  </div>
                ))}
              </div>
            </MapContainer>
          )}
        </div>

        {/* Sidebar lista zone – UC-15 step 3.3 */}
        <div className="w-72 shrink-0 bg-white border-l border-slate-200 overflow-y-auto">
          <div className="p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
              {zoneVisibili.length} {t.densita.zone}
            </p>
            <div className="space-y-2">
              {[...zoneVisibili]
                .sort((a, b) => a.numMezzi - b.numMezzi)
                .map(z => {
                  const color = densityColor(z.numMezzi, soglia);
                  return (
                    <div
                      key={z.IDZona}
                      className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                          <p className="text-sm font-medium text-slate-800 truncate">{z.nome}</p>
                        </div>
                        <span className="text-sm font-bold shrink-0 ml-2" style={{ color }}>
                          {z.numMezzi}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1 pl-4.5">
                        <span className="text-[10px] text-slate-400 capitalize">{z.tipo}</span>
                        <span className="text-[10px] text-emerald-500 font-medium">
                          {z.numDisponibili} {t.densita.disponibili}
                        </span>
                      </div>
                    </div>
                  );
                })}
              {zoneVisibili.length === 0 && !caricamento && (
                <p className="text-sm text-slate-400 text-center py-4">{t.densita.nessunaDato}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
