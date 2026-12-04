/**
 * UC-7 PrenotaMezzo – step 4.3
 * Overlay di conferma prenotazione con conto alla rovescia.
 *
 * Rimane visibile finché la prenotazione è attiva o l'utente la annulla.
 * Quando il timer scade, notifica l'utente e chiama onScaduta.
 */

import React, { useEffect, useRef } from 'react';
import { useI18n } from '../../../i18n';
import { useCountdown, formatCountdown } from '../../../hooks/useCountdown';

const TIPO_EMOJI: Record<string, string> = {
  auto:    '🚗',
  bici:    '🚲',
  scooter: '🛵',
};

interface Props {
  IDPrenotazione: string;
  scadenza:       string;
  modello:        string;
  targa:          string;
  tipologia:      string;
  IDMezzo:        string;
  onScaduta:      () => void;
  onSblocca:      () => void;  // apre DocumentazioneModal → UC-8
}

export function BookingConfirmation({
  scadenza,
  modello,
  targa,
  tipologia,
  onScaduta,
  onSblocca,
}: Props) {
  const { t } = useI18n();
  const secondi = useCountdown(scadenza);
  const notificatoRef = useRef(false);

  useEffect(() => {
    if (secondi === 0 && !notificatoRef.current) {
      notificatoRef.current = true;
      onScaduta();
    }
  }, [secondi, onScaduta]);

  const urgente = secondi > 0 && secondi < 120; // ultimi 2 min

  return (
    /* Overlay scuro che copre il pannello della mappa */
    <div className="absolute inset-0 z-[1100] flex flex-col items-center justify-end
                    bg-slate-900/40 backdrop-blur-[2px]">

      {/* Pannello bianco slide-up */}
      <div className="w-full bg-white rounded-t-3xl shadow-2xl px-6 pt-6 pb-10
                      animate-[slideUp_0.3s_ease-out]">

        {/* Intestazione */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center text-2xl">
            {TIPO_EMOJI[tipologia] ?? '🚗'}
          </div>
          <div>
            <p className="text-xs font-medium text-brand-600 uppercase tracking-wide">
              {t.prenotazione.confermata}
            </p>
            <h2 className="text-lg font-semibold text-slate-900">{modello}</h2>
            <p className="text-sm text-slate-500">{targa}</p>
          </div>
          {/* Checkmark */}
          <div className="ml-auto w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
            <svg className="w-5 h-5 text-emerald-600" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd" />
            </svg>
          </div>
        </div>

        {/* Countdown */}
        <div className={`rounded-2xl p-5 mb-6 text-center transition-colors ${
          urgente ? 'bg-red-50 border border-red-200' : 'bg-brand-50 border border-brand-100'
        }`}>
          <p className={`text-xs font-semibold uppercase tracking-widest mb-2 ${
            urgente ? 'text-red-500' : 'text-brand-600'
          }`}>
            {t.prenotazione.tempoResiduo}
          </p>
          <p className={`text-5xl font-mono font-bold tabular-nums ${
            urgente ? 'text-red-600' : 'text-brand-700'
          }`}>
            {secondi > 0 ? formatCountdown(secondi) : '--:--'}
          </p>
          {urgente && (
            <p className="text-xs text-red-500 mt-2">⚡ Affrettati!</p>
          )}
        </div>

        {/* Azioni */}
        <div className="flex flex-col gap-3">
          {/* Sblocca mezzo – UC-8 EffettuaCorsa */}
          <button
            onClick={onSblocca}
            disabled={secondi === 0}
            className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white
                       font-semibold text-sm transition-colors disabled:opacity-40
                       disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
                clipRule="evenodd" />
            </svg>
            {t.prenotazione.sblocca}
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
