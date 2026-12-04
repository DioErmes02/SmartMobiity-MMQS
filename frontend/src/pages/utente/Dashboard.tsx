/**
 * Dashboard Utente – Mappa
 *   UC-2  VisualizzaMezzi
 *   UC-3  VisualizzaCaratteristicheMezzo
 *
 * Schermata di sola visualizzazione: mostra i mezzi disponibili e le loro
 * caratteristiche. La pianificazione del percorso (UC-5) e la prenotazione
 * (UC-7) sono in schermate separate ("Trova percorso", "Prenota mezzo").
 *
 * IIN-3: refresh automatico mezzi ogni 30s.
 * IQ-2:  selettore IT/EN nell'header (UtenteLayout).
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';
import { MapView } from './components/MapView';
import { FilterBar } from './components/FilterBar';
import { VehicleDetails } from './components/VehicleDetails';
import type { MezzoUI, TipologiaMezzo } from '../../types/mezzo';

const CITY_CENTER = { lat: 45.4654, lon: 9.1866 };
const REFRESH_MS  = 30_000;

type PanelMode = 'none' | 'details';

export function UtenteDashboard() {
  const { t } = useI18n();

  const [userPos,   setUserPos]  = useState(CITY_CENTER);
  const [posWarn,   setPosWarn]  = useState(false);
  const [raggioKm,  setRaggioKm] = useState(1.5);
  const [tipologia, setTipologia] = useState<TipologiaMezzo | null>(null);
  const [mezzi,     setMezzi]    = useState<MezzoUI[]>([]);
  const [ultimoAgg, setUltimoAgg] = useState<Date | null>(null);

  const [panelMode, setPanelMode] = useState<PanelMode>('none');
  const [selected,  setSelected]  = useState<MezzoUI | null>(null);

  const fetchRef = useRef<(() => void) | null>(null);

  // ── Fetch mezzi (UC-2) ──
  const fetchMezzi = useCallback(async (
    lat: number, lon: number, raggio: number, tipo: TipologiaMezzo | null,
  ) => {
    try {
      const params: Record<string, string> = { lat: String(lat), lon: String(lon), raggio: String(raggio) };
      if (tipo) params.tipologia = tipo;
      const res = await apiClient.get<{ mezzi: MezzoUI[] }>('/mezzi', { params });
      setMezzi(res.data.mezzi);
      setUltimoAgg(new Date());
      setSelected(prev => prev ? (res.data.mezzi.find(m => m.IDMezzo === prev.IDMezzo) ?? null) : null);
    } catch { /* silenzioso */ }
  }, []);

  useEffect(() => { fetchRef.current = () => fetchMezzi(userPos.lat, userPos.lon, raggioKm, tipologia); });
  useEffect(() => { fetchMezzi(userPos.lat, userPos.lon, raggioKm, tipologia); },
    [userPos, raggioKm, tipologia]); // eslint-disable-line
  useEffect(() => {
    const id = setInterval(() => fetchRef.current?.(), REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  // ── Geolocalizzazione ──
  useEffect(() => {
    if (!navigator.geolocation) { setPosWarn(true); return; }
    navigator.geolocation.getCurrentPosition(
      p  => setUserPos({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => setPosWarn(true),
      { timeout: 8000 },
    );
  }, []);

  const handleSelectMezzo = (m: MezzoUI) => { setSelected(m); setPanelMode('details'); };
  const handleClosePanel  = () => { setSelected(null); setPanelMode('none'); };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-200">

      {/* Mappa full-screen */}
      <div className="absolute inset-0 pt-[52px] pb-[64px]">
        <MapView
          userLat={userPos.lat}
          userLon={userPos.lon}
          raggioKm={raggioKm}
          mezzi={mezzi}
          selected={selected}
          onSelect={handleSelectMezzo}
        />
      </div>

      {/* Overlay controlli */}
      <div className="absolute inset-0 pt-[52px] pb-[64px] pointer-events-none">
        <div className="relative h-full">

          <FilterBar
            raggio={raggioKm}
            tipologia={tipologia}
            totale={mezzi.length}
            ultimoAggiornamento={ultimoAgg}
            onRaggioChange={r => { setRaggioKm(r); setSelected(null); setPanelMode('none'); }}
            onTipologiaChange={tp => { setTipologia(tp); setSelected(null); setPanelMode('none'); }}
          />

          {posWarn && (
            <div className="absolute top-4 right-4 z-[1000] pointer-events-auto
                            bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5
                            flex items-center gap-2 shadow-sm max-w-xs">
              <span className="text-amber-500 text-sm">⚠️</span>
              <p className="text-xs text-amber-700">{t.comune.posizione}</p>
              <button onClick={() => setPosWarn(false)} className="text-amber-400 hover:text-amber-600 ml-1">
                <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd" />
                </svg>
              </button>
            </div>
          )}

          {mezzi.length === 0 && ultimoAgg && panelMode === 'none' && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000] pointer-events-auto
                            bg-white/95 backdrop-blur-sm border border-slate-200 rounded-2xl
                            px-5 py-3 shadow-lg">
              <p className="text-sm text-slate-500 text-center">{t.mezzi.nessunMezzo}</p>
            </div>
          )}

          {/* UC-3 – Dettagli mezzo (sola visualizzazione) */}
          {panelMode === 'details' && selected && (
            <VehicleDetails mezzo={selected} onClose={handleClosePanel} />
          )}

        </div>
      </div>
    </div>
  );
}
