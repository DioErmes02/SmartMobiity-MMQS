/**
 * UC-8 EffettuaCorsa – step 8 / UC-9 MettiInPausa
 *
 * Overlay attivo durante la corsa. Mostra:
 *   - Stato (attiva / in pausa)
 *   - Timer elapsed (contaore)
 *   - Costo stimato in tempo reale (IIN-3: aggiornato ogni 5s)
 *   - Tasto Pausa / Riprendi (UC-9)
 *   - Tasto Termina corsa
 * IQ-2: multilingua.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../../i18n';

const TARIFFA_PER_MIN: Record<string, number> = {
  auto: 0.28, scooter: 0.20, bici: 0.12,
};
const SOSTA_FACTOR = 0.5;

const TIPO_EMOJI: Record<string, string> = {
  auto: '🚗', bici: '🚲', scooter: '🛵',
};

interface Props {
  IDCorsa:     string;
  statoCorsa:  'attiva' | 'inPausa';
  inizioCorsa: string;
  inizioSosta: string | null;
  modello:     string;
  targa:       string;
  tipologia:   string;
  onPausa:     () => Promise<void>;
  onRiprendi:  () => Promise<void>;
  onTermina:   () => Promise<void>;
}

// Formatta secondi → HH:MM:SS
function formatElapsed(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

export function CorsaAttivaOverlay({
  IDCorsa: _IDCorsa,
  statoCorsa,
  inizioCorsa,
  inizioSosta,
  modello,
  targa,
  tipologia,
  onPausa,
  onRiprendi,
  onTermina,
}: Props) {
  const { t } = useI18n();
  const [ora,         setOra]         = useState(new Date());
  const [azione,      setAzione]      = useState<'pausa' | 'riprendi' | 'termina' | null>(null);

  // IIN-3: aggiorna ogni secondo il timer, ogni 5s il costo stimato
  useEffect(() => {
    const id = setInterval(() => setOra(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Calcolo elapsed e costo client-side
  const calcola = useCallback(() => {
    const inizio = new Date(inizioCorsa);
    const tariffa = TARIFFA_PER_MIN[tipologia] ?? 0.20;

    let durataSostaMs = 0;
    if (inizioSosta) {
      const fine = statoCorsa === 'inPausa' ? ora : ora; // in pausa: sosta in corso
      durataSostaMs = Math.max(0, ora.getTime() - new Date(inizioSosta).getTime());
      if (statoCorsa !== 'inPausa') durataSostaMs = 0; // se ripresa, si calcola solo passata
    }

    const durataTotaleMs  = ora.getTime() - inizio.getTime();
    const durataSostaMin  = durataSostaMs / 60_000;
    const durataAttivaMin = Math.max(0, (durataTotaleMs - durataSostaMs) / 60_000);
    const costo = durataAttivaMin * tariffa + durataSostaMin * tariffa * SOSTA_FACTOR;
    const elapsedSec = Math.floor(durataTotaleMs / 1000);

    return { costo, elapsedSec };
  }, [inizioCorsa, inizioSosta, statoCorsa, tipologia, ora]);

  const { costo, elapsedSec } = calcola();
  const inPausa = statoCorsa === 'inPausa';

  const handlePausa = async () => {
    setAzione('pausa');
    try { await onPausa(); } finally { setAzione(null); }
  };
  const handleRiprendi = async () => {
    setAzione('riprendi');
    try { await onRiprendi(); } finally { setAzione(null); }
  };
  const handleTermina = async () => {
    setAzione('termina');
    try { await onTermina(); } finally { setAzione(null); }
  };

  return (
    <div className="absolute inset-0 z-[1100] flex flex-col items-center justify-end
                    bg-slate-900/40 backdrop-blur-[2px]">

      <div className="w-full bg-white rounded-t-3xl shadow-2xl px-6 pt-6 pb-10
                      animate-[slideUp_0.3s_ease-out]">

        {/* Intestazione */}
        <div className="flex items-center gap-3 mb-5">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-colors ${
            inPausa ? 'bg-amber-50' : 'bg-brand-50'
          }`}>
            {TIPO_EMOJI[tipologia] ?? '🚗'}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full
                               text-[11px] font-bold uppercase tracking-wide ${
                inPausa
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  inPausa ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'
                }`} />
                {inPausa ? t.corsa.inPausa : t.corsa.attiva}
              </span>
            </div>
            <h2 className="text-base font-semibold text-slate-900 mt-0.5">{modello}</h2>
            <p className="text-xs text-slate-400">{targa}</p>
          </div>
        </div>

        {/* Timer + costo */}
        <div className={`rounded-2xl p-5 mb-5 transition-colors ${
          inPausa ? 'bg-amber-50 border border-amber-100' : 'bg-brand-50 border border-brand-100'
        }`}>
          <div className="flex items-end justify-between">
            <div>
              <p className={`text-[10px] font-semibold uppercase tracking-widest mb-1 ${
                inPausa ? 'text-amber-500' : 'text-brand-500'
              }`}>
                {t.corsa.durata}
              </p>
              <p className={`text-4xl font-mono font-black tabular-nums ${
                inPausa ? 'text-amber-700' : 'text-brand-700'
              }`}>
                {formatElapsed(elapsedSec)}
              </p>
              {inPausa && (
                <p className="text-xs text-amber-500 mt-1">{t.corsa.tariffaSosta}</p>
              )}
            </div>
            <div className="text-right">
              <p className={`text-[10px] font-semibold uppercase tracking-widest mb-1 ${
                inPausa ? 'text-amber-500' : 'text-brand-500'
              }`}>
                {t.corsa.costoStimato}
              </p>
              <p className={`text-2xl font-bold ${
                inPausa ? 'text-amber-700' : 'text-brand-700'
              }`}>
                € {costo.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {/* Azioni */}
        <div className="flex flex-col gap-3">
          {/* Pausa / Riprendi – UC-9 */}
          {!inPausa ? (
            <button
              onClick={handlePausa}
              disabled={!!azione}
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white
                         font-semibold text-sm transition-colors disabled:opacity-50
                         flex items-center justify-center gap-2"
            >
              {azione === 'pausa' ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"/>
                </svg>
              )}
              {t.corsa.metti_in_pausa}
            </button>
          ) : (
            <button
              onClick={handleRiprendi}
              disabled={!!azione}
              className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white
                         font-semibold text-sm transition-colors disabled:opacity-50
                         flex items-center justify-center gap-2"
            >
              {azione === 'riprendi' ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd"/>
                </svg>
              )}
              {t.corsa.riprendi}
            </button>
          )}

          {/* Termina corsa */}
          <button
            onClick={handleTermina}
            disabled={!!azione}
            className="w-full py-3 rounded-xl border border-slate-200 text-slate-700
                       hover:border-red-300 hover:text-red-600 hover:bg-red-50
                       font-medium text-sm transition-colors disabled:opacity-50
                       flex items-center justify-center gap-2"
          >
            {azione === 'termina' ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd"/>
              </svg>
            )}
            {t.corsa.termina}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>
    </div>
  );
}
