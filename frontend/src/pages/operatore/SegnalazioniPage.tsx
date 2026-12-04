/**
 * UC-18 ControllaSegnalazioni – area Operatore
 *
 * Elenco completo delle segnalazioni con filtro per stato e categoria.
 * IQ-2: multilingua.
 */

import React, { useState, useEffect } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

interface SegnalazioneDettaglio {
  IDSegnalazione:  string;
  categoria:       string;
  descrizione:     string;
  stato:           'aperta' | 'inLavorazione' | 'chiusa';
  tempoRisoluzione: string | null;
  IDUtente:        string;
  nomeUtente:      string;
  emailUtente:     string;
  IDMezzo:         string | null;
  tipologiaMezzo:  string | null;
  targaMezzo:      string | null;
}

const STATO_COLORS: Record<string, string> = {
  aperta:       'bg-red-100 text-red-700',
  inLavorazione:'bg-amber-100 text-amber-700',
  chiusa:       'bg-emerald-100 text-emerald-700',
};

const CATEGORIA_EMOJI: Record<string, string> = {
  problemaTecnico:    '🔧',
  mezzo:              '🛵',
  reclamo:            '📣',
  noleggioEPagamento: '💳',
  altro:              '❓',
};

export function SegnalazioniPage() {
  const { t } = useI18n();

  const [segnalazioni, setSegnalazioni] = useState<SegnalazioneDettaglio[]>([]);
  const [caricamento,  setCaricamento]  = useState(true);
  const [errore,       setErrore]       = useState<string | null>(null);
  const [filtroStato,  setFiltroStato]  = useState<string | null>(null);
  const [filtroCateg,  setFiltroCateg]  = useState<string | null>(null);

  useEffect(() => {
    apiClient.get<{ segnalazioni: SegnalazioneDettaglio[] }>('/segnalazioni')
      .then(r => { setSegnalazioni(r.data.segnalazioni); setCaricamento(false); })
      .catch(() => { setErrore(t.segnalazioniOP.errore); setCaricamento(false); });
  }, [t.segnalazioniOP.errore]);

  const stati     = ['aperta', 'inLavorazione', 'chiusa'] as const;
  const categorie = ['problemaTecnico', 'mezzo', 'reclamo', 'noleggioEPagamento', 'altro'];

  const filtrate = segnalazioni.filter(s => {
    if (filtroStato && s.stato !== filtroStato) return false;
    if (filtroCateg && s.categoria !== filtroCateg) return false;
    return true;
  });

  return (
    <div className="flex flex-col h-full">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t.segnalazioniOP.titolo}</h2>
            <p className="text-sm text-slate-500 mt-0.5">{t.segnalazioniOP.sottotitolo}</p>
          </div>
          <div className="flex gap-2 shrink-0 flex-wrap">
            {stati.map(s => (
              <button
                key={s}
                onClick={() => setFiltroStato(filtroStato === s ? null : s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  filtroStato === s
                    ? STATO_COLORS[s] + ' border-transparent'
                    : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                }`}
              >
                {t.segnalazioniOP.stati[s]}
                {' '}({segnalazioni.filter(sg => sg.stato === s).length})
              </button>
            ))}
          </div>
        </div>

        {/* Filtro categoria */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setFiltroCateg(null)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
              !filtroCateg
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
            }`}
          >
            Tutte ({segnalazioni.length})
          </button>
          {categorie.map(c => (
            <button
              key={c}
              onClick={() => setFiltroCateg(filtroCateg === c ? null : c)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                filtroCateg === c
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
              }`}
            >
              {CATEGORIA_EMOJI[c]} {t.segnalazione.categorie[c as keyof typeof t.segnalazione.categorie]}
              {' '}({segnalazioni.filter(s => s.categoria === c).length})
            </button>
          ))}
        </div>
      </div>

      {/* ── Lista ──────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {errore && (
          <div className="m-6 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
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

        {!caricamento && filtrate.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <p className="text-sm">{t.segnalazioniOP.nessunaDato}</p>
          </div>
        )}

        <div className="p-4 sm:p-5 space-y-3 max-w-4xl mx-auto w-full">
          {filtrate.map(s => {
            const codice = s.IDSegnalazione.slice(0, 8).toUpperCase();
            return (
              <div key={s.IDSegnalazione}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

                {/* Intestazione */}
                <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-xl shrink-0">
                    {CATEGORIA_EMOJI[s.categoria] ?? '❓'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 text-sm leading-tight">
                      {t.segnalazione.categorie[s.categoria as keyof typeof t.segnalazione.categorie]}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400">#{codice}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${STATO_COLORS[s.stato]}`}>
                    {t.segnalazioniOP.stati[s.stato]}
                  </span>
                </div>

                {/* Descrizione */}
                <div className="px-5 py-3">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    {t.segnalazioniOP.descrizioneCompleta}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">{s.descrizione}</p>
                </div>

                {/* Meta: utente / mezzo / tempo */}
                <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-100
                                grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      {t.segnalazioniOP.utente}
                    </p>
                    <p className="text-sm text-slate-700 truncate">{s.nomeUtente}</p>
                    <p className="text-xs text-slate-400 truncate">{s.emailUtente}</p>
                  </div>

                  {s.IDMezzo ? (
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                        {t.segnalazioniOP.mezzo}
                      </p>
                      <p className="text-sm text-slate-700 capitalize truncate">{s.tipologiaMezzo}</p>
                      <p className="text-xs font-mono text-slate-400">{s.targaMezzo}</p>
                    </div>
                  ) : <div className="hidden sm:block" />}

                  {s.tempoRisoluzione ? (
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                        {t.segnalazioniOP.tempoRisoluzione}
                      </p>
                      <p className="text-sm font-semibold text-emerald-600">⏱️ {s.tempoRisoluzione}</p>
                    </div>
                  ) : <div className="hidden sm:block" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
