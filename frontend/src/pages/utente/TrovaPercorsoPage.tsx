/**
 * UC-5 TrovaPercorso (+ UC-6 CalcolaStimaCosto, incluso)
 *
 * Pre-condizioni: utente autenticato + mezzo selezionato + destinazione inserita.
 * Solo dopo aver soddisfatto queste pre-condizioni l'utente visualizza i percorsi
 * (standard / ottimizzato) e la relativa stima del costo.
 *
 * Questa schermata è separata dalla Mappa e raggiungibile dalla barra inferiore.
 * Non prevede la prenotazione (che resta nella schermata Mappa).
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';
import { MapView } from './components/MapView';
import { RoutePanel } from './components/RoutePanel';
import type { MezzoUI } from '../../types/mezzo';
import type { RisultatoPercorsi, Destinazione } from '../../types/percorso';

const CITY_CENTER = { lat: 45.4654, lon: 9.1866 };

const TIPO_EMOJI: Record<string, string> = { auto: '🚗', bici: '🚲', scooter: '🛵' };

export function TrovaPercorsoPage() {
  const { t } = useI18n();

  const [userPos,         setUserPos]         = useState(CITY_CENTER);
  const [mezzi,           setMezzi]           = useState<MezzoUI[]>([]);
  const [selected,        setSelected]        = useState<MezzoUI | null>(null);
  const [destinazione,    setDestinazione]    = useState<Destinazione | null>(null);
  const [percorsi,        setPercorsi]        = useState<RisultatoPercorsi | null>(null);
  const [routeSelezionata,setRouteSelezionata]= useState<'standard' | 'ottimizzato'>('ottimizzato');
  const [calcolando,      setCalcolando]      = useState(false);
  const [erroreRoute,     setErroreRoute]     = useState<string | null>(null);

  // Geolocalizzazione (fallback al centro città)
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      p  => setUserPos({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => {},
      { timeout: 8000 },
    );
  }, []);

  // Fetch di TUTTI i mezzi disponibili (nessun filtro raggio)
  useEffect(() => {
    apiClient.get<{ mezzi: MezzoUI[] }>('/mezzi', {
      params: { lat: String(userPos.lat), lon: String(userPos.lon), tutti: 'true' },
    })
      .then(r => setMezzi(r.data.mezzi))
      .catch(() => {});
  }, [userPos]);

  // UC-5/UC-6: calcola percorsi (richiede mezzo + destinazione)
  const calcolaPercorsi = useCallback(async (dest: Destinazione, mezzo: MezzoUI) => {
    setCalcolando(true);
    setErroreRoute(null);
    setPercorsi(null);
    try {
      const res = await apiClient.post<RisultatoPercorsi>('/percorsi/calcola', {
        partenzaLat:     mezzo.lat,
        partenzaLon:     mezzo.lon,
        destinazioneLat: dest.lat,
        destinazioneLon: dest.lon,
        IDMezzo:         mezzo.IDMezzo,
      });
      setPercorsi(res.data);
      setRouteSelezionata('ottimizzato');
    } catch {
      setErroreRoute(t.percorso.erroreCalcolo);
    } finally {
      setCalcolando(false);
    }
  }, [t]);

  const handleSelezionaMezzo = (m: MezzoUI | null) => {
    setSelected(m);
    if (m && destinazione) {
      calcolaPercorsi(destinazione, m);
    } else if (!m) {
      // Chiusura/deselezione: azzera destinazione (rimuove il marker 📍) e percorsi
      setDestinazione(null);
      setPercorsi(null);
      setErroreRoute(null);
    } else {
      setPercorsi(null);
    }
  };

  const handleDestinazioneSet = (d: Destinazione) => {
    setDestinazione(d);
    if (selected) calcolaPercorsi(d, selected);
  };

  // Click sulla mappa: reverse geocoding per ottenere l'indirizzo della destinazione
  const handleMapClick = async (lat: number, lon: number) => {
    if (!selected) return;
    const coordLabel = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
    // Imposta subito con le coordinate, poi prova a risolvere l'indirizzo
    handleDestinazioneSet({ lat, lon, nome: coordLabel });
    try {
      const params = new URLSearchParams({ lat: String(lat), lon: String(lon), format: 'json', zoom: '18' });
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
        headers: { 'Accept-Language': 'it' },
      });
      const data = await res.json() as { display_name?: string };
      if (data.display_name) {
        const nome = data.display_name.split(',').slice(0, 2).join(',').trim();
        setDestinazione({ lat, lon, nome });
      }
    } catch { /* mantiene le coordinate come etichetta */ }
  };

  const handleDestinazioneClear = () => {
    setDestinazione(null);
    setPercorsi(null);
    setErroreRoute(null);
  };

  return (
    <div className="absolute inset-0 pt-[52px] pb-[64px]">
      {/* Mappa a tutto schermo */}
      <div className="absolute inset-0 pt-[52px] pb-[64px]">
        <MapView
          userLat={userPos.lat}
          userLon={userPos.lon}
          raggioKm={0}
          mostraRaggio={false}
          fitToMezzi={!destinazione}
          mezzi={mezzi}
          selected={selected}
          onSelect={handleSelezionaMezzo}
          destinazione={destinazione}
          percorsoStd={percorsi?.standard ?? null}
          percorsoOtt={percorsi?.ottimizzato ?? null}
          routeSelezionata={routeSelezionata}
          onMapClick={handleMapClick}
        />
      </div>

      {/* Overlay controlli */}
      <div className="absolute inset-0 pt-[52px] pb-[64px] pointer-events-none">
        <div className="relative h-full">

          {/* Selettore mezzo (pre-condizione: mezzo selezionato) */}
          <div className="absolute top-3 left-3 right-3 z-[1000] pointer-events-auto
                          bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200/80 p-3">
            <p className="text-sm font-semibold text-slate-900">{t.percorso.trovapercorso}</p>
            <p className="text-xs text-slate-500 mt-0.5 mb-2">{t.percorso.sottotitoloPagina}</p>
            <select
              value={selected?.IDMezzo ?? ''}
              onChange={e => handleSelezionaMezzo(mezzi.find(m => m.IDMezzo === e.target.value) ?? null)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm
                         text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">{t.percorso.selezionaMezzo}</option>
              {mezzi.map(m => (
                <option key={m.IDMezzo} value={m.IDMezzo}>
                  {TIPO_EMOJI[m.tipologia]} {m.modello} – {m.targa}
                </option>
              ))}
            </select>
            {mezzi.length === 0 && (
              <p className="text-xs text-slate-400 mt-2">{t.percorso.nessunMezzo}</p>
            )}
          </div>

          {/* Pannello destinazione + percorsi (solo dopo aver selezionato un mezzo) */}
          {selected && (
            <RoutePanel
              mezzo={selected}
              destinazione={destinazione}
              risultato={percorsi}
              calcolando={calcolando}
              errore={erroreRoute}
              onDestinazioneSet={handleDestinazioneSet}
              onDestinazioneClear={handleDestinazioneClear}
              onRouteSelezionata={setRouteSelezionata}
              routeSelezionata={routeSelezionata}
              onClose={() => handleSelezionaMezzo(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
