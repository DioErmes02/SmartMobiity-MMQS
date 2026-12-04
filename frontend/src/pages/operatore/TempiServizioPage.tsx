/**
 * UC-14 MonitoraTempiServizioClienti – area Operatore
 *
 * KPI globali + breakdown per categoria con tempi medi di risoluzione.
 * IQ-2: multilingua.
 */

import React, { useState, useEffect } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

interface StatCategoria {
  categoria:    string;
  totale:       number;
  chiuse:       number;
  mediaSecondi: number | null;
}

interface TempiData {
  totale:       number;
  chiuse:       number;
  mediaSecondi: number | null;
  perCategoria: StatCategoria[];
}

function formatTempo(secondi: number | null): string {
  if (secondi == null) return '—';
  const h = Math.floor(secondi / 3600);
  const m = Math.floor((secondi % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m} min`;
}

export function TempiServizioPage() {
  const { t } = useI18n();

  const [dati,       setDati]       = useState<TempiData | null>(null);
  const [caricamento,setCaricamento]= useState(true);
  const [errore,     setErrore]     = useState<string | null>(null);

  useEffect(() => {
    apiClient.get<TempiData>('/flotta/tempi-servizio')
      .then(r => { setDati(r.data); setCaricamento(false); })
      .catch(() => { setErrore(t.tempiServizio.errore); setCaricamento(false); });
  }, [t.tempiServizio.errore]);

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="px-6 py-6 max-w-4xl w-full mx-auto space-y-8">

        {/* ── Titolo ─────────────────────────────────────────── */}
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.tempiServizio.titolo}</h2>
          <p className="text-sm text-slate-500 mt-0.5">{t.tempiServizio.sottotitolo}</p>
        </div>

        {errore && (
          <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {errore}
          </div>
        )}

        {caricamento && (
          <div className="flex items-center justify-center h-32">
            <svg className="w-6 h-6 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        )}

        {dati && (
          <>
            {/* ── Hero KPI (stile CO₂) ─────────────────────── */}
            <div className="bg-gradient-to-br from-brand-600 to-emerald-600 rounded-3xl p-8 text-white shadow-xl">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-widest opacity-80">
                    {t.tempiServizio.mediaGlobale}
                  </p>
                  <p className="text-6xl font-black mt-2 tabular-nums">
                    {formatTempo(dati.mediaSecondi)}
                  </p>
                </div>
                <div className="w-16 h-16 bg-white/15 rounded-2xl flex items-center justify-center text-4xl">
                  ⏱️
                </div>
              </div>

              <div className="flex items-center gap-2 text-white/70 text-xs mt-6">
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd" />
                </svg>
                <span>{t.tempiServizio.totale}: {dati.chiuse}</span>
              </div>
            </div>

            {/* Nota metodologica */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-500">
              {t.tempiServizio.nota}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
