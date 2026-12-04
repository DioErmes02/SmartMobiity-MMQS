/**
 * UC-12 InviaSegnalazione
 *
 * Flusso in 3 step:
 *   1. Selezione categoria
 *   2. Inserimento dati (ID mezzo se categoria='mezzo' + descrizione)
 *   3. Conferma ricezione (AI-2)
 *
 * IQ-2: multilingua (it/en)
 */

import React, { useState } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

type Categoria = 'problemaTecnico' | 'mezzo' | 'reclamo' | 'noleggioEPagamento' | 'altro';

const CATEGORIE: Categoria[] = [
  'problemaTecnico',
  'mezzo',
  'reclamo',
  'noleggioEPagamento',
  'altro',
];

const CAT_EMOJI: Record<Categoria, string> = {
  problemaTecnico:    '🔧',
  mezzo:              '🚗',
  reclamo:            '📣',
  noleggioEPagamento: '💳',
  altro:              '💬',
};

export function SegnalazionePage() {
  const { t } = useI18n();

  const [step,        setStep]        = useState<'form' | 'successo'>('form');
  const [categoria,   setCategoria]   = useState<Categoria | null>(null);
  const [IDMezzo,     setIDMezzo]     = useState('');
  const [descrizione, setDescrizione] = useState('');
  const [inviando,    setInviando]    = useState(false);
  const [errore,      setErrore]      = useState<string | null>(null);
  const [confermaID,  setConfermaID]  = useState('');

  const handleInvia = async () => {
    if (!categoria || !descrizione.trim()) return;
    setInviando(true);
    setErrore(null);
    try {
      const res = await apiClient.post<{ IDSegnalazione: string; messaggio: string }>(
        '/segnalazioni',
        {
          categoria,
          descrizione: descrizione.trim(),
          ...(categoria === 'mezzo' && IDMezzo.trim() ? { IDMezzo: IDMezzo.trim() } : {}),
        },
      );
      setConfermaID(res.data.IDSegnalazione.slice(0, 8).toUpperCase());
      setStep('successo');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { messaggio?: string } } })
        ?.response?.data?.messaggio;
      setErrore(msg ?? t.segnalazione.erroreGenerico);
    } finally {
      setInviando(false);
    }
  };

  const handleNuova = () => {
    setStep('form');
    setCategoria(null);
    setIDMezzo('');
    setDescrizione('');
    setErrore(null);
    setConfermaID('');
  };

  return (
    <div className="absolute inset-0 bg-slate-50 overflow-y-auto pt-[52px] pb-20">

      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-slate-200/80
                      px-5 pt-14 pb-4 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">{t.segnalazione.titolo}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t.segnalazione.sottotitolo}</p>
      </div>

      <div className="px-4 py-5">

        {/* ── STEP: SUCCESSO ────────────────────────────────────── */}
        {step === 'successo' && (
          <div className="flex flex-col items-center text-center pt-8">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mb-5">
              <svg className="w-10 h-10 text-emerald-600" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">
              {t.segnalazione.successoTitolo}
            </h2>
            {/* AI-2: notifica di conferma di ricezione */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-4 mb-8 max-w-sm">
              <p className="text-sm text-emerald-800">
                {t.segnalazione.successoMsg(confermaID)}
              </p>
            </div>
            <button
              onClick={handleNuova}
              className="px-6 py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm
                         hover:bg-brand-700 transition-colors"
            >
              {t.segnalazione.nuovaSegnalazione}
            </button>
          </div>
        )}

        {/* ── STEP: FORM ────────────────────────────────────────── */}
        {step === 'form' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

            {/* Colonna sinistra: selezione categoria */}
            <div>
              <p className="text-sm font-semibold text-slate-700 mb-3">
                {t.segnalazione.scegliCategoria}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {CATEGORIE.map(cat => (
                  <button
                    key={cat}
                    onClick={() => { setCategoria(cat); setIDMezzo(''); }}
                    className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border text-left
                                transition-all font-medium text-sm ${
                      categoria === cat
                        ? 'border-brand-400 bg-brand-50 text-brand-800 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xl">{CAT_EMOJI[cat]}</span>
                    {t.segnalazione.categorie[cat]}
                  </button>
                ))}
              </div>
            </div>

            {/* Colonna destra: appare dopo la scelta della categoria */}
            {categoria && (
              <div className="space-y-5">

                {/* Step 3.1.1: ID mezzo (solo se categoria = 'mezzo') */}
                {categoria === 'mezzo' && (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      {t.segnalazione.idMezzo}
                    </label>
                    <input
                      type="text"
                      value={IDMezzo}
                      onChange={e => setIDMezzo(e.target.value)}
                      placeholder={t.segnalazione.idMezzoPh}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5
                                 text-sm text-slate-900 placeholder-slate-400
                                 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                    />
                  </div>
                )}

                {/* Step 4-5: Descrizione */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    {t.segnalazione.descrizione}
                  </label>
                  <textarea
                    value={descrizione}
                    onChange={e => setDescrizione(e.target.value)}
                    placeholder={t.segnalazione.descrizionePh}
                    rows={5}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3
                               text-sm text-slate-900 placeholder-slate-400 resize-none
                               focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                  />
                  <p className="text-xs text-slate-400 mt-1 text-right">
                    {descrizione.length} / 1000
                  </p>
                </div>

                {/* Errore */}
                {errore && (
                  <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                    {errore}
                  </div>
                )}

                {/* Step 6: Pulsante invio */}
                <button
                  onClick={handleInvia}
                  disabled={!descrizione.trim() || inviando}
                  className="w-full py-4 rounded-xl bg-brand-600 text-white font-semibold text-sm
                             hover:bg-brand-700 transition-colors
                             disabled:opacity-40 disabled:cursor-not-allowed
                             flex items-center justify-center gap-2"
                >
                  {inviando ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      {t.segnalazione.invioInCorso}
                    </>
                  ) : t.segnalazione.invia}
                </button>

              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
