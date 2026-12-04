/**
 * UC-20 VisualizzaNumeroCorse
 *
 * Step 2: mostra totale corse nell'arco temporale predefinito (ultimi 30 gg).
 * Step 4: filtri per tipologia e arco temporale configurabile.
 * IIN-3: auto-refresh ogni 30s.
 * IQ-2:  multilingua.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

const REFRESH_MS = 30_000;

type TipologiaFiltro = '' | 'auto' | 'bici' | 'scooter';

interface GiornoCorse {
  giorno:  string;
  auto:    number;
  bici:    number;
  scooter: number;
  totale:  number;
}

interface CorseReport {
  totale:      number;
  perTipologia: Record<string, number>;
  perGiorno:   GiornoCorse[];
}

const TIPO_EMOJI: Record<string, string> = { auto: '🚗', bici: '🚲', scooter: '🛵' };
const TIPO_COLOR_BAR: Record<string, string> = {
  auto:    'fill-blue-500',
  bici:    'fill-emerald-500',
  scooter: 'fill-amber-500',
};
const TIPO_BG_CARD: Record<string, string> = {
  auto:    'bg-blue-50 border-blue-100 text-blue-700',
  bici:    'bg-emerald-50 border-emerald-100 text-emerald-700',
  scooter: 'bg-amber-50 border-amber-100 text-amber-700',
};

// ── SVG Bar Chart ─────────────────────────────────────────────

function BarChart({
  data,
  tipologia,
}: {
  data:      GiornoCorse[];
  tipologia: TipologiaFiltro;
}) {
  if (!data.length) return null;

  const W = 600;
  const H = 140;
  const PAD_LEFT = 28;
  const PAD_BOTTOM = 30;
  const chartW = W - PAD_LEFT;
  const chartH = H - PAD_BOTTOM;

  const maxVal = Math.max(...data.map(d => d.totale), 1);
  const barW   = Math.max(6, Math.min(32, (chartW / data.length) * 0.6));
  const gap    = chartW / data.length;

  const getVal = (d: GiornoCorse) =>
    tipologia ? ((d as unknown as Record<string, number>)[tipologia] ?? 0) : d.totale;

  const colorClass = tipologia ? TIPO_COLOR_BAR[tipologia] : 'fill-brand-500';

  // Mostra max 7 label sull'asse X
  const step = Math.max(1, Math.floor(data.length / 7));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      style={{ minHeight: 110 }}
      aria-label="Bar chart corse per giorno"
    >
      {/* Asse Y – linee guida */}
      {[0, 0.25, 0.5, 0.75, 1].map(frac => {
        const y = chartH - frac * chartH;
        const val = Math.round(maxVal * frac);
        return (
          <g key={frac}>
            <line x1={PAD_LEFT} y1={y} x2={W} y2={y}
              stroke="#e2e8f0" strokeWidth="1" strokeDasharray="4 3" />
            {frac > 0 && (
              <text x={PAD_LEFT - 4} y={y + 4} textAnchor="end"
                className="fill-slate-400" style={{ fontSize: 8 }}>
                {val}
              </text>
            )}
          </g>
        );
      })}

      {/* Barre */}
      {data.map((d, i) => {
        const val  = getVal(d);
        const x    = PAD_LEFT + i * gap + gap / 2 - barW / 2;
        const barH = (val / maxVal) * chartH;
        const y    = chartH - barH;
        return (
          <g key={d.giorno}>
            <rect x={x} y={y} width={barW} height={Math.max(barH, 0)}
              rx="3" className={colorClass} opacity="0.85" />
            {/* Label X */}
            {i % step === 0 && (
              <text
                x={x + barW / 2}
                y={H - 4}
                textAnchor="middle"
                className="fill-slate-400"
                style={{ fontSize: 8 }}
              >
                {d.giorno.slice(5)} {/* MM-DD */}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ── Pagina principale ─────────────────────────────────────────

function isoToday(): string { return new Date().toISOString().slice(0, 10); }
function iso30DaysAgo(): string {
  const d = new Date(); d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

export function CorsePage() {
  const { t } = useI18n();

  const [dataInizio,  setDataInizio]  = useState(iso30DaysAgo());
  const [dataFine,    setDataFine]    = useState(isoToday());
  const [tipologia,   setTipologia]   = useState<TipologiaFiltro>('');
  const [report,      setReport]      = useState<CorseReport | null>(null);
  const [caricamento, setCaricamento] = useState(true);
  const [errore,      setErrore]      = useState<string | null>(null);
  const [ultimoAgg,   setUltimoAgg]   = useState<Date | null>(null);

  const carica = useCallback(async () => {
    setErrore(null);
    try {
      const params: Record<string, string> = { dataInizio, dataFine };
      if (tipologia) params.tipologia = tipologia;
      const res = await apiClient.get<CorseReport>('/report/corse', { params });
      setReport(res.data);
      setUltimoAgg(new Date());
    } catch {
      setErrore('Impossibile caricare i dati. Riprova.');
    } finally {
      setCaricamento(false);
    }
  }, [dataInizio, dataFine, tipologia]);

  useEffect(() => { setCaricamento(true); carica(); }, [carica]);

  // IIN-3: auto-refresh ogni 30s
  useEffect(() => {
    const id = setInterval(carica, REFRESH_MS);
    return () => clearInterval(id);
  }, [carica]);

  const TIPOLOGIE: { value: TipologiaFiltro; label: string }[] = [
    { value: '',        label: t.ap.corse.tutti },
    { value: 'auto',    label: '🚗 Auto' },
    { value: 'bici',    label: '🚲 Bici' },
    { value: 'scooter', label: '🛵 Scooter' },
  ];

  // IQ-4: export CSV per sistemi software AP
  const handleExportCsv = () => {
    const token  = localStorage.getItem('sm_token');
    const params = new URLSearchParams({ dataInizio, dataFine });
    if (tipologia) params.set('tipologia', tipologia);
    const url = `/api/report/corse/export?${params}`;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const a  = document.createElement('a');
        a.href   = URL.createObjectURL(blob);
        a.download = `report-corse-${dataInizio}_${dataFine}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
      });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">

      {/* Intestazione */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t.ap.corse.titolo}</h2>
          <p className="text-sm text-slate-500 mt-1">{t.ap.corse.sottotitolo}</p>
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

      {/* ── Filtri – UC-20 step 4 ──────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-4">

          {/* Date range */}
          <div className="flex items-end gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t.ap.corse.dal}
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
                {t.ap.corse.al}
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

          {/* Tipologia – UC-20 step 4.1 */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.ap.corse.filtraTipologia}
            </label>
            <div className="flex gap-1.5">
              {TIPOLOGIE.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setTipologia(opt.value)}
                  className={`px-3 h-9 rounded-lg text-sm font-medium border transition-all ${
                    tipologia === opt.value
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Shortcut ultimi 30 gg */}
          <button
            onClick={() => { setDataInizio(iso30DaysAgo()); setDataFine(isoToday()); }}
            className="h-9 px-3 rounded-lg text-xs font-semibold text-slate-500
                       border border-slate-200 hover:bg-slate-100 transition-colors"
          >
            {t.ap.corse.ultimi30}
          </button>

          {ultimoAgg && (
            <span className="text-xs text-slate-400 ml-auto">
              {ultimoAgg.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {errore && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          {errore}
        </div>
      )}

      {/* ── KPI Cards – UC-20 step 3 e 4.4 ─────────────────── */}
      {caricamento ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[0,1,2,3].map(i => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse h-24" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* Totale */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm
                          sm:col-span-1 flex flex-col">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              {t.ap.corse.totale}
            </p>
            <p className="text-4xl font-black text-brand-600 mt-2 tabular-nums">
              {report?.totale ?? 0}
            </p>
          </div>

          {/* Per tipologia */}
          {(['auto', 'bici', 'scooter'] as const).map(tip => (
            <div
              key={tip}
              className={`rounded-2xl border p-5 shadow-sm flex flex-col ${TIPO_BG_CARD[tip]}`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide opacity-70">
                {TIPO_EMOJI[tip]} {tip}
              </p>
              <p className="text-4xl font-black mt-2 tabular-nums">
                {report?.perTipologia?.[tip] ?? 0}
              </p>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
