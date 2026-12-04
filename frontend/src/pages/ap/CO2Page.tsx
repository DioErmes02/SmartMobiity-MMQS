/**
 * UC-19 VisualizzaCO2Risparmiata
 *
 * Mostra la stima kg CO₂ risparmiati complessivamente e per tipologia.
 * IIN-3: auto-refresh ogni 30s.
 * IQ-2:  multilingua.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

const REFRESH_MS = 30_000;

interface CO2PerTipologia {
  tipologia:    string;
  numCorse:     number;
  distanzaKm:   number;
  co2KgSalvata: number;
}

interface CO2Report {
  totaleCO2Kg:    number;
  numCorseTotali: number;
  perTipologia:   CO2PerTipologia[];
}

const TIPO_EMOJI:  Record<string, string> = { auto: '🚗', bici: '🚲', scooter: '🛵' };
const TIPO_COLOR:  Record<string, string> = {
  auto:    'bg-blue-500',
  bici:    'bg-emerald-500',
  scooter: 'bg-amber-500',
};
const TIPO_BG: Record<string, string> = {
  auto:    'bg-blue-50 border-blue-100',
  bici:    'bg-emerald-50 border-emerald-100',
  scooter: 'bg-amber-50 border-amber-100',
};
const TIPO_TEXT: Record<string, string> = {
  auto:    'text-blue-700',
  bici:    'text-emerald-700',
  scooter: 'text-amber-700',
};

function SkeletonCard() {
  return <div className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse h-32" />;
}

export function CO2Page() {
  const { t } = useI18n();

  const [report,    setReport]    = useState<CO2Report | null>(null);
  const [errore,    setErrore]    = useState<string | null>(null);
  const [ultimoAgg, setUltimoAgg] = useState<Date | null>(null);

  const carica = useCallback(async () => {
    try {
      const res = await apiClient.get<CO2Report>('/report/co2');
      setReport(res.data);
      setUltimoAgg(new Date());
      setErrore(null);
    } catch {
      setErrore('Impossibile caricare i dati. Riprova più tardi.');
    }
  }, []);

  useEffect(() => { carica(); }, [carica]);

  // IIN-3: auto-refresh ogni 30s
  useEffect(() => {
    const id = setInterval(carica, REFRESH_MS);
    return () => clearInterval(id);
  }, [carica]);

  const totaleCO2 = report?.totaleCO2Kg ?? 0;
  const kmEvitati = totaleCO2 / 0.12; // 120g/km → kg/km = 0.12

  // IQ-4: export CSV per sistemi software AP
  const handleExportCsv = () => {
    const token = localStorage.getItem('sm_token');
    const url   = `/api/report/co2/export`;
    const a     = document.createElement('a');
    a.href      = url;
    a.setAttribute('download', '');
    // Il fetch con auth header è necessario perché l'endpoint richiede JWT
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        a.href = URL.createObjectURL(blob);
        a.click();
        URL.revokeObjectURL(a.href);
      });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">

      {/* Intestazione sezione */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t.ap.co2.titolo}</h2>
          <p className="text-sm text-slate-500 mt-1">{t.ap.co2.sottotitolo}</p>
        </div>
        {/* IQ-4: pulsante export CSV */}
        <button
          onClick={handleExportCsv}
          disabled={!report}
          className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200
                     bg-white text-slate-600 text-sm font-medium hover:border-brand-300
                     hover:text-brand-700 hover:bg-brand-50 transition-colors disabled:opacity-40"
        >
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd"
              d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
              clipRule="evenodd" />
          </svg>
          {t.ap.esportaCsv}
        </button>
      </div>

      {errore && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          {errore}
        </div>
      )}

      {/* ── Hero KPI ───────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-brand-600 to-emerald-600 rounded-3xl p-8 text-white shadow-xl">
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest opacity-80">
              {t.ap.co2.co2Label}
            </p>
            {report ? (
              <>
                <p className="text-6xl font-black mt-2 tabular-nums">
                  {t.ap.co2.kgTotali(totaleCO2)}
                </p>
                <p className="text-white/70 text-sm mt-2">
                  {t.ap.co2.kmEquivalenti(kmEvitati)}
                </p>
              </>
            ) : (
              <div className="mt-2 h-16 w-48 bg-white/20 rounded-xl animate-pulse" />
            )}
          </div>
          <div className="w-16 h-16 bg-white/15 rounded-2xl flex items-center justify-center text-4xl">
            🌿
          </div>
        </div>

        {report && (
          <div className="flex items-center gap-2 text-white/70 text-xs">
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd" />
            </svg>
            <span>{t.ap.co2.numCorse(report.numCorseTotali)}</span>
            {ultimoAgg && (
              <span className="ml-auto opacity-60">
                {t.ap.co2.aggiornamento} · {ultimoAgg.toLocaleTimeString()}
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── Nota metodologica ──────────────────────────────── */}
      <div className="bg-slate-100 rounded-xl px-5 py-4 text-xs text-slate-500 space-y-1">
        <p className="font-semibold text-slate-600">Nota metodologica</p>
        <p>Stima basata su: velocità media urbana (auto 30 km/h · scooter 25 km/h · bici 15 km/h) e fattori emissione del veicolo privato evitato (auto 120 g/km · scooter 80 g/km · bici→auto 120 g/km).</p>
      </div>
    </div>
  );
}
