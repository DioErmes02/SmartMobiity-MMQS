/**
 * UC-7 PrenotaMezzo (+ UC-8 EffettuaCorsa, UC-9 MettiInPausa che ne derivano)
 *
 * Schermata separata, raggiungibile dalla barra inferiore.
 * Pre-condizioni: utente autenticato, metodo di pagamento valido, nessuna
 * prenotazione attiva (verificate lato server). Mostra TUTTI i mezzi prenotabili
 * (mappa senza raggio + elenco laterale); selezionandone uno e premendo
 * "Prenota" il mezzo viene riservato con timer (AI-2). La patente per
 * auto/scooter è verificata lato server (AI-1).
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';
import { MapView } from './components/MapView';
import { VehicleDetails } from './components/VehicleDetails';
import { BookingConfirmation }  from './components/BookingConfirmation';
import { DocumentazioneModal } from './components/DocumentazioneModal';
import { CorsaAttivaOverlay }  from './components/CorsaAttivaOverlay';
import { RiepilogoCorsa }      from './components/RiepilogoCorsa';
import type { MezzoUI } from '../../types/mezzo';

const CITY_CENTER = { lat: 45.4654, lon: 9.1866 };
const REFRESH_MS  = 30_000;

const TIPO_EMOJI: Record<string, string> = { auto: '🚗', bici: '🚲', scooter: '🛵' };

interface PrenotazioneAttiva {
  IDPrenotazione: string;
  scadenza:       string;
  IDMezzo:        string;
  tipologia:      string;
  modello:        string;
  targa:          string;
}

interface CorsaAttiva {
  IDCorsa:     string;
  statoCorsa:  'attiva' | 'inPausa';
  inizioCorsa: string;
  inizioSosta: string | null;
  IDMezzo:     string;
  tipologia:   string;
  modello:     string;
  targa:       string;
}

interface RiepilogoCorsaData {
  durataTotaleMin:     number;
  durataAttivaMin:     number;
  durataSostaMin:      number;
  costoBrutto:         number;
  minutiPianoUsati:    number;
  creditoBonusUsato:   number;
  costoNetto:          number;
  bonusZonaGuadagnato: number;
  pagamentoEffettuato: boolean;
  IDTransazione:       string | null;
  metodoPagamento:     string | null;
  messaggio:           string;
}

// ── Errore prenotazione ───────────────────────────────────────
function BookingErrorBanner({ codice, onClose }: { codice: string; onClose: () => void }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const MSG: Record<string, string> = {
    PATENTE_RICHIESTA:         t.prenotazione.errorePatente,
    PATENTE_RICHIESTA_CORSA:   t.prenotazione.errorePatenteCorsa,
    METODO_PAGAMENTO_MANCANTE: t.prenotazione.errorePagamento,
    PRENOTAZIONE_GIA_ATTIVA:   t.prenotazione.erroreAttiva,
    MEZZO_NON_DISPONIBILE:     t.prenotazione.erroreDisponibilita,
  };
  // Errori risolvibili dalla sezione Profilo (documenti / metodi di pagamento)
  const mostraLinkProfilo = ['PATENTE_RICHIESTA', 'PATENTE_RICHIESTA_CORSA', 'METODO_PAGAMENTO_MANCANTE'].includes(codice);

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1002]
                    bg-red-50 border border-red-200 rounded-2xl px-5 py-3.5 shadow-lg
                    flex items-start gap-3 max-w-sm w-[calc(100%-2rem)]">
      <span className="text-red-500 text-lg shrink-0">⚠️</span>
      <div className="flex-1">
        <p className="text-sm text-red-800">{MSG[codice] ?? t.prenotazione.erroreGenerico}</p>
        {mostraLinkProfilo && (
          <button
            onClick={() => { onClose(); navigate('/utente/profilo'); }}
            className="mt-1.5 text-sm font-semibold text-red-700 underline hover:text-red-900"
          >
            {t.prenotazione.vaiAlProfilo} →
          </button>
        )}
      </div>
      <button onClick={onClose} className="text-red-300 hover:text-red-500 shrink-0">
        <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd" />
        </svg>
      </button>
    </div>
  );
}

export function PrenotaMezzoPage() {
  const { t } = useI18n();

  const [userPos,   setUserPos]  = useState(CITY_CENTER);
  const [mezzi,     setMezzi]    = useState<MezzoUI[]>([]);
  const [selected,  setSelected]  = useState<MezzoUI | null>(null);
  const [mezzoPrenotato, setMezzoPrenotato] = useState<MezzoUI | null>(null);

  const [prenotazione,   setPrenotazione]   = useState<PrenotazioneAttiva | null>(null);
  const [prenotando,     setPrenotando]     = useState(false);
  const [erroreBooking,  setErroreBooking]  = useState<string | null>(null);

  const [corsaAttiva,        setCorsaAttiva]        = useState<CorsaAttiva | null>(null);
  const [showDocumentazione, setShowDocumentazione] = useState(false);
  const [riepilogo,          setRiepilogo]          = useState<RiepilogoCorsaData | null>(null);

  const fetchRef = useRef<(() => void) | null>(null);
  const corsaRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchCorsaAttiva = useCallback(async () => {
    try {
      const res = await apiClient.get<{ corsa: CorsaAttiva | null }>('/corse/attiva');
      setCorsaAttiva(res.data.corsa);
    } catch { /* silenzioso */ }
  }, []);

  useEffect(() => {
    if (corsaAttiva) {
      corsaRef.current = setInterval(fetchCorsaAttiva, REFRESH_MS);
    } else if (corsaRef.current) {
      clearInterval(corsaRef.current); corsaRef.current = null;
    }
    return () => { if (corsaRef.current) clearInterval(corsaRef.current); };
  }, [!!corsaAttiva, fetchCorsaAttiva]); // eslint-disable-line

  useEffect(() => {
    apiClient.get<{ prenotazione: PrenotazioneAttiva | null }>('/corse/prenotazione/attiva')
      .then(r => {
        if (r.data.prenotazione) {
          setPrenotazione(r.data.prenotazione);
          // Recupera il mezzo prenotato per mostrarlo (da solo) sulla mappa
          apiClient.get<MezzoUI>(`/mezzi/${r.data.prenotazione.IDMezzo}`)
            .then(m => setMezzoPrenotato(m.data))
            .catch(() => {});
        }
      })
      .catch(() => {});
    fetchCorsaAttiva();
  }, []); // eslint-disable-line

  // Fetch di TUTTI i mezzi prenotabili (nessun filtro raggio)
  const fetchMezzi = useCallback(async (lat: number, lon: number) => {
    try {
      const res = await apiClient.get<{ mezzi: MezzoUI[] }>('/mezzi', {
        params: { lat: String(lat), lon: String(lon), tutti: 'true' },
      });
      setMezzi(res.data.mezzi);
      setSelected(prev => prev ? (res.data.mezzi.find(m => m.IDMezzo === prev.IDMezzo) ?? null) : null);
    } catch { /* silenzioso */ }
  }, []);

  useEffect(() => { fetchRef.current = () => fetchMezzi(userPos.lat, userPos.lon); });
  useEffect(() => { fetchMezzi(userPos.lat, userPos.lon); }, [userPos]); // eslint-disable-line
  useEffect(() => {
    const id = setInterval(() => fetchRef.current?.(), REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      p  => setUserPos({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => {},
      { timeout: 8000 },
    );
  }, []);

  // ── UC-7: prenota ──
  const handlePrenota = useCallback(async () => {
    if (!selected) return;
    setPrenotando(true);
    setErroreBooking(null);
    try {
      const res = await apiClient.post<PrenotazioneAttiva>('/corse/prenota', { IDMezzo: selected.IDMezzo });
      setPrenotazione(res.data);
      setMezzoPrenotato(selected);   // mostra solo questo mezzo sulla mappa
      setSelected(null);
    } catch (err: unknown) {
      const codice = (err as { response?: { data?: { codice?: string } } })?.response?.data?.codice ?? 'ERRORE_GENERICO';
      setErroreBooking(codice);
    } finally {
      setPrenotando(false);
    }
  }, [selected]);

  const handlePrenotazioneScaduta = () => { setPrenotazione(null); setMezzoPrenotato(null); fetchRef.current?.(); };

  // ── UC-8: avvio corsa ──
  // Mezzo su cui avviare la corsa: da prenotazione (ramo "mezzo prenotato")
  // oppure dal mezzo disponibile selezionato (ramo "mezzo selezionato").
  const mezzoAvvio = prenotazione
    ? { IDMezzo: prenotazione.IDMezzo, modello: prenotazione.modello, targa: prenotazione.targa, tipologia: prenotazione.tipologia }
    : selected
      ? { IDMezzo: selected.IDMezzo, modello: selected.modello, targa: selected.targa, tipologia: selected.tipologia }
      : null;

  const handleSblocca = () => setShowDocumentazione(true);   // da prenotazione (BookingConfirmation)

  // Avvio diretto da mezzo disponibile selezionato: per auto/scooter verifica
  // subito la patente (AI-1) prima di aprire la documentazione.
  const handleAvviaDiretto = async () => {
    if (!selected) return;
    if (selected.tipologia === 'auto' || selected.tipologia === 'scooter') {
      try {
        const r = await apiClient.get<{ valida: boolean }>('/corse/patente-valida');
        if (!r.data.valida) { setErroreBooking('PATENTE_RICHIESTA_CORSA'); return; }
      } catch { setErroreBooking('ERRORE_GENERICO'); return; }
    }
    setShowDocumentazione(true);
  };

  const handleAvviaCorsa = useCallback(async (urlDocumentazione: string) => {
    if (!mezzoAvvio) return;
    try {
      const res = await apiClient.post<CorsaAttiva & { messaggio: string }>('/corse/avvia', {
        IDMezzo: mezzoAvvio.IDMezzo,
        urlDocumentazione,
      });
      setShowDocumentazione(false);
      setPrenotazione(null);
      setMezzoPrenotato(null);
      setSelected(null);
      setCorsaAttiva({
        IDCorsa:     res.data.IDCorsa,
        statoCorsa:  'attiva',
        inizioCorsa: res.data.inizioCorsa,
        inizioSosta: null,
        IDMezzo:     mezzoAvvio.IDMezzo,
        tipologia:   mezzoAvvio.tipologia,
        modello:     mezzoAvvio.modello,
        targa:       mezzoAvvio.targa,
      });
    } catch (err: unknown) {
      // Es. AI-1: patente non valida per auto/scooter all'avvio diretto
      let codice = (err as { response?: { data?: { codice?: string } } })?.response?.data?.codice ?? 'ERRORE_GENERICO';
      if (codice === 'PATENTE_RICHIESTA') codice = 'PATENTE_RICHIESTA_CORSA';
      setShowDocumentazione(false);
      setErroreBooking(codice);
    }
  }, [mezzoAvvio]);

  // ── UC-9: pausa / riprendi ──
  const handleMettiInPausa = useCallback(async () => {
    if (!corsaAttiva) return;
    await apiClient.post(`/corse/${corsaAttiva.IDCorsa}/pausa`);
    setCorsaAttiva(prev => prev ? { ...prev, statoCorsa: 'inPausa', inizioSosta: new Date().toISOString() } : null);
  }, [corsaAttiva]);

  const handleRiprendiCorsa = useCallback(async () => {
    if (!corsaAttiva) return;
    await apiClient.post(`/corse/${corsaAttiva.IDCorsa}/riprendi`);
    setCorsaAttiva(prev => prev ? { ...prev, statoCorsa: 'attiva', inizioSosta: null } : null);
  }, [corsaAttiva]);

  const handleTerminaCorsa = useCallback(async () => {
    if (!corsaAttiva) return;
    // IIN-4: posizione di rilascio dal MAP & GPS SERVICE (geolocalizzazione dispositivo)
    const posizione = await new Promise<{ lat: number; lon: number } | null>((resolve) => {
      if (!navigator.geolocation) { resolve(null); return; }
      navigator.geolocation.getCurrentPosition(
        p  => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
        () => resolve(null),
        { timeout: 8000 },
      );
    });
    const res = await apiClient.post<RiepilogoCorsaData>(
      `/corse/${corsaAttiva.IDCorsa}/termina`,
      posizione ?? {},
    );
    setCorsaAttiva(null);
    setRiepilogo(res.data);
    fetchRef.current?.();
  }, [corsaAttiva]);

  const inFlusso = !!prenotazione || !!corsaAttiva;

  // Mappa: con una prenotazione attiva mostra solo il mezzo prenotato;
  // durante la corsa nessun mezzo prenotabile; altrimenti tutti i disponibili.
  const mezziMappa = prenotazione
    ? (mezzoPrenotato ? [mezzoPrenotato] : [])
    : (corsaAttiva ? [] : mezzi);

  return (
    <div className="absolute inset-0 pt-[52px] pb-[64px] flex">

      {/* Area mappa */}
      <div className="relative flex-1">
        <MapView
          userLat={userPos.lat}
          userLon={userPos.lon}
          raggioKm={0}
          mostraRaggio={false}
          fitToMezzi
          mezzi={mezziMappa}
          selected={selected}
          onSelect={(m) => setSelected(m)}
        />

        {erroreBooking && (
          <BookingErrorBanner codice={erroreBooking} onClose={() => setErroreBooking(null)} />
        )}

        {/* UC-7 step 2-4: dettaglio mezzo + Prenota */}
        {selected && !inFlusso && (
          <VehicleDetails
            mezzo={selected}
            onClose={() => setSelected(null)}
            onPrenota={handlePrenota}
            onAvviaCorsa={handleAvviaDiretto}
            prenotando={prenotando}
            mostraDettagli={false}
          />
        )}

        {/* UC-7 step 5-6: conferma + countdown */}
        {prenotazione && !corsaAttiva && (
          <BookingConfirmation
            IDPrenotazione={prenotazione.IDPrenotazione}
            scadenza={prenotazione.scadenza}
            modello={prenotazione.modello}
            targa={prenotazione.targa}
            tipologia={prenotazione.tipologia}
            IDMezzo={prenotazione.IDMezzo}
            onScaduta={handlePrenotazioneScaduta}
            onSblocca={handleSblocca}
          />
        )}

        {showDocumentazione && mezzoAvvio && (
          <DocumentazioneModal
            modello={mezzoAvvio.modello}
            targa={mezzoAvvio.targa}
            tipologia={mezzoAvvio.tipologia}
            onConferma={handleAvviaCorsa}
            onAnnulla={() => setShowDocumentazione(false)}
          />
        )}

        {corsaAttiva && !riepilogo && (
          <CorsaAttivaOverlay
            IDCorsa={corsaAttiva.IDCorsa}
            statoCorsa={corsaAttiva.statoCorsa}
            inizioCorsa={corsaAttiva.inizioCorsa}
            inizioSosta={corsaAttiva.inizioSosta}
            modello={corsaAttiva.modello}
            targa={corsaAttiva.targa}
            tipologia={corsaAttiva.tipologia}
            onPausa={handleMettiInPausa}
            onRiprendi={handleRiprendiCorsa}
            onTermina={handleTerminaCorsa}
          />
        )}

        {riepilogo && (
          <RiepilogoCorsa riepilogo={riepilogo} onChiudi={() => setRiepilogo(null)} />
        )}
      </div>

      {/* Sidebar elenco mezzi prenotabili */}
      <div className="w-72 shrink-0 bg-white border-l border-slate-200 overflow-y-auto">
        <div className="px-4 py-4">
          <h2 className="text-sm font-bold text-slate-900">{t.prenotazione.titoloPagina}</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">{t.prenotazione.sottotitoloPagina}</p>

          {inFlusso ? (
            <p className="text-sm text-slate-500 py-4">
              {prenotazione ? t.prenotazione.confermata : t.corsa.attiva}
            </p>
          ) : (
          <>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
            {t.mezzi.mezziTrovati(mezzi.length)}
          </p>

          <div className="space-y-2">
            {mezzi.map(m => {
              const isSel = selected?.IDMezzo === m.IDMezzo;
              return (
                <button
                  key={m.IDMezzo}
                  onClick={() => setSelected(m)}
                  disabled={inFlusso}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors disabled:opacity-50 ${
                    isSel
                      ? 'border-brand-400 bg-brand-50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg shrink-0">{TIPO_EMOJI[m.tipologia]}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-800 truncate">{m.modello}</p>
                      <p className="text-[11px] text-slate-400">{m.targa}</p>
                    </div>
                    {m.distanzaKm !== undefined && (
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {m.distanzaKm < 1 ? t.mezzi.distanza(m.distanzaKm) : t.mezzi.distanzaKm(m.distanzaKm)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
            {mezzi.length === 0 && (
              <p className="text-sm text-slate-400 text-center py-6">{t.mezzi.nessunMezzo}</p>
            )}
          </div>
          </>
          )}
        </div>
      </div>
    </div>
  );
}
