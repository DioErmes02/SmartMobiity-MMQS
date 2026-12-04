/**
 * UC-13 ControllaStatoMezzi – area Operatore
 *
 * Elenco completo della flotta con filtri configurabili:
 *   - step 3.1  Filtro per stato (multi-selezione)
 *   - step 4.1  Soglia autonomia residua (slider)
 *   - step 5.1  Toggle manutenzione periodica scaduta
 * IQ-2: multilingua.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

interface MezzoFlotta {
  IDMezzo:              string;
  tipologia:            'auto' | 'bici' | 'scooter';
  stato:                string;
  modello:              string;
  targa:                string;
  autonomia:            number;
  livelloBatteria:      number;
  lat:                  number;
  lon:                  number;
  richiedeManutenzione: boolean;
}

const STATI = ['disponibile', 'prenotato', 'inUso', 'inAnomalia', 'nonDisponibile'] as const;

const STATO_STYLE: Record<string, string> = {
  disponibile:    'bg-emerald-100 text-emerald-700',
  prenotato:      'bg-blue-100   text-blue-700',
  inUso:          'bg-brand-100  text-brand-700',
  inAnomalia:     'bg-red-100    text-red-700',
  nonDisponibile: 'bg-slate-100  text-slate-500',
};

const TIPO_EMOJI: Record<string, string> = {
  auto:    '🚗',
  bici:    '🚲',
  scooter: '🛵',
};


export function FlottaPage() {
  const { t } = useI18n();

  const [mezzi,        setMezzi]        = useState<MezzoFlotta[]>([]);
  const [caricamento,  setCaricamento]  = useState(true);
  const [statiSel,     setStatiSel]     = useState<Set<string>>(new Set());
  const [sogliaAut,    setSogliaAut]    = useState(100);   // UC-13 step 4.1
  const [soloManut,    setSoloManut]    = useState(false); // UC-13 step 5.1
  const [sogliaAttiva, setSogliaAttiva] = useState(false);

  const carica = useCallback(async () => {
    try {
      const r = await apiClient.get<{ mezzi: MezzoFlotta[] }>('/flotta');
      setMezzi(r.data.mezzi);
    } catch {
      // silent
    } finally {
      setCaricamento(false);
    }
  }, []);

  useEffect(() => { carica(); }, [carica]);

  const toggleStato = (s: string) => {
    setStatiSel(prev => {
      const ns = new Set(prev);
      ns.has(s) ? ns.delete(s) : ns.add(s);
      return ns;
    });
  };

  const filtrati = mezzi.filter(m => {
    if (statiSel.size > 0 && !statiSel.has(m.stato)) return false;
    if (sogliaAttiva && m.autonomia >= sogliaAut)     return false;
    if (soloManut && !m.richiedeManutenzione)          return false;
    return true;
  });

  const maxAut = Math.max(...mezzi.map(m => m.autonomia), 100);

  // Contatori per i chip stato
  const contatoreStato = (s: string) => mezzi.filter(m => m.stato === s).length;

  return (
    <div className="flex flex-col h-full">

      {/* ── Header + filtri ─────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shrink-0 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t.flotta.titolo}</h2>
            <p className="text-sm text-slate-500 mt-0.5">{t.flotta.sottotitolo}</p>
          </div>
          <div className="text-sm font-medium text-slate-500">
            {filtrati.length} / {mezzi.length} {t.flotta.mezzi}
          </div>
        </div>

        {/* Filtro stato – step 3.1 */}
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
            {t.flotta.filtroStato}
          </span>
          {STATI.map(s => (
            <button
              key={s}
              onClick={() => toggleStato(s)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                statiSel.has(s)
                  ? STATO_STYLE[s] + ' border-transparent'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
              }`}
            >
              {t.flotta.stati[s]} ({contatoreStato(s)})
            </button>
          ))}
          {statiSel.size > 0 && (
            <button
              onClick={() => setStatiSel(new Set())}
              className="text-xs text-slate-400 hover:text-slate-600 underline"
            >
              {t.flotta.resetFiltri}
            </button>
          )}
        </div>

        {/* Filtri avanzati */}
        <div className="flex flex-wrap gap-6 items-end">
          {/* Soglia autonomia – step 4.1 */}
          <div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
              <input
                type="checkbox"
                checked={sogliaAttiva}
                onChange={e => setSogliaAttiva(e.target.checked)}
                className="rounded accent-brand-600"
              />
              {t.flotta.sogliaAutonomia}:
              <span className="text-brand-600 font-bold">{sogliaAut} km</span>
            </label>
            <input
              type="range"
              min={0}
              max={maxAut}
              value={sogliaAut}
              onChange={e => { setSogliaAut(Number(e.target.value)); setSogliaAttiva(true); }}
              className="w-48 h-1.5 rounded-full accent-brand-600"
            />
          </div>

          {/* Toggle manutenzione periodica – step 5.1 */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <div
              onClick={() => setSoloManut(v => !v)}
              className={`relative w-9 h-5 rounded-full transition-colors ${
                soloManut ? 'bg-amber-500' : 'bg-slate-200'
              }`}
            >
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                soloManut ? 'translate-x-4' : 'translate-x-0.5'
              }`} />
            </div>
            <span className="text-xs font-semibold text-slate-600">
              {t.flotta.soloManutenzione}
              {soloManut && (
                <span className="ml-1 text-amber-600">
                  ({mezzi.filter(m => m.richiedeManutenzione).length})
                </span>
              )}
            </span>
          </label>
        </div>
      </div>

      {/* ── Tabella flotta ──────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        {caricamento ? (
          <div className="flex items-center justify-center h-32">
            <svg className="w-6 h-6 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 bg-slate-50 z-10">
              <tr className="border-b border-slate-200">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide w-8" />
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  {t.flotta.col.mezzo}
                </th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  {t.flotta.col.stato}
                </th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrati.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center py-12 text-slate-400 text-sm">
                    {t.flotta.nessunMezzo}
                  </td>
                </tr>
              )}
              {filtrati.map(m => (
                <tr key={m.IDMezzo} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-center text-base">
                    {TIPO_EMOJI[m.tipologia]}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{m.modello}</p>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                      {m.IDMezzo.slice(0, 8).toUpperCase()}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATO_STYLE[m.stato] ?? ''}`}>
                      {t.flotta.stati[m.stato] ?? m.stato}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {m.richiedeManutenzione && (
                      <span title={t.flotta.manutenzioneNecessaria} className="text-amber-500">
                        <svg className="w-4 h-4 inline" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd"
                            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd" />
                        </svg>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
