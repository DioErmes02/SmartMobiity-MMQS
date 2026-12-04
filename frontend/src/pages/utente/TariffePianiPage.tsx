/**
 * UC-10 VisualizzaPianiTariffari
 *
 * IQ-2: multilingua (it/en)
 * Post-condition: acquisto → minutiResidui += piano.minutiInclusi
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

interface Piano {
  IDPianoTariffario: string;
  descrizione:       string;
  costo:             number;
  minutiInclusi:     number;
}

interface PianoUtente {
  minutiResidui:     number | null;
  saldoCreditoBonus: number;
  pianoCorrente:     Piano | null;
  metodoPagamento:   string | null;  // UC-11 step 2
}

function formatEuro(n: number): string {
  return `€ ${n.toFixed(2)}`;
}

function SpeedIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
        clipRule="evenodd" />
    </svg>
  );
}

export function TariffePianiPage() {
  const { t } = useI18n();

  const [piani,        setPiani]        = useState<Piano[]>([]);
  const [pianoUtente,  setPianoUtente]  = useState<PianoUtente | null>(null);
  const [caricamento,  setCaricamento]  = useState(true);
  const [conferma,     setConferma]     = useState<Piano | null>(null);
  const [acquistando,  setAcquistando]  = useState(false);
  const [successo,     setSuccesso]     = useState<string | null>(null);
  const [errore,       setErrore]       = useState<string | null>(null);
  const [esitoTx,      setEsitoTx]      = useState<{ IDTransazione: string; metodoPagamento: string; importo: number } | null>(null);

  const caricaDati = useCallback(async () => {
    try {
      const [rPiani, rUtente] = await Promise.all([
        apiClient.get<{ piani: Piano[] }>('/piani'),
        apiClient.get<PianoUtente>('/piani/utente'),
      ]);
      setPiani(rPiani.data.piani);
      setPianoUtente(rUtente.data);
    } catch {
      setErrore(t.piani.erroreGenerico);
    } finally {
      setCaricamento(false);
    }
  }, [t]);

  useEffect(() => { caricaDati(); }, [caricaDati]);

  // Un solo piano attivo per volta: con minuti residui > 0 non si può acquistare.
  const haPianoAttivo = (pianoUtente?.minutiResidui ?? 0) > 0;

  const handleAcquista = async () => {
    if (!conferma) return;
    setAcquistando(true);
    setErrore(null);
    try {
      const res = await apiClient.post<{
        minutiAggiunti: number;
        costoAddebitato: number;
        IDTransazione:  string;
        metodoPagamento: string;
      }>(`/piani/${conferma.IDPianoTariffario}/acquista`);
      setConferma(null);
      // UC-11 step 4: mostra esito transazione
      setEsitoTx({
        IDTransazione:  res.data.IDTransazione,
        metodoPagamento: res.data.metodoPagamento,
        importo:        res.data.costoAddebitato,
      });
      setSuccesso(t.piani.acquistoCompletato(res.data.minutiAggiunti));
      await caricaDati();
    } catch (err: unknown) {
      setConferma(null);
      const codice = (err as { response?: { data?: { codice?: string } } })
        ?.response?.data?.codice;
      setErrore(
        codice === 'METODO_PAGAMENTO_MANCANTE' ? t.piani.errorePagamento
        : codice === 'PIANO_GIA_ATTIVO'        ? t.piani.pianoAttivo
        : t.piani.erroreGenerico,
      );
    } finally {
      setAcquistando(false);
    }
  };

  return (
    <div className="absolute inset-0 bg-slate-50 overflow-y-auto pt-[52px] pb-20">

      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-slate-200/80
                      px-5 pt-14 pb-4 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">{t.piani.titolo}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t.piani.sottotitolo}</p>
      </div>

      <div className="px-4 py-5 space-y-4">

        {/* Piano corrente */}
        {pianoUtente && (
          <div className="bg-brand-600 rounded-2xl p-5 text-white shadow-lg shadow-brand-600/20">
            <p className="text-xs font-semibold uppercase tracking-wide opacity-80 mb-2">
              {t.piani.pianoCorrente}
            </p>
            {pianoUtente.pianoCorrente ? (
              <>
                <p className="text-lg font-bold">{pianoUtente.pianoCorrente.descrizione}</p>
                <div className="flex items-center gap-2 mt-3">
                  <SpeedIcon />
                  <span className="text-sm font-semibold">
                    {t.piani.minutiResidui(pianoUtente.minutiResidui ?? 0)}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-white/80 text-sm">{t.piani.nessunPiano}</p>
            )}
          </div>
        )}

        {/* Toast successo */}
        {successo && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3
                          flex items-start gap-3">
            <span className="text-emerald-600 mt-0.5">✓</span>
            <p className="text-sm text-emerald-800">{successo}</p>
            <button onClick={() => setSuccesso(null)} className="ml-auto text-emerald-400 hover:text-emerald-600">
              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd" />
              </svg>
            </button>
          </div>
        )}

        {/* Toast errore */}
        {errore && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3
                          flex items-start gap-3">
            <span className="text-red-500 mt-0.5">⚠</span>
            <p className="text-sm text-red-700">{errore}</p>
            <button onClick={() => setErrore(null)} className="ml-auto text-red-300 hover:text-red-500">
              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd" />
              </svg>
            </button>
          </div>
        )}

        {/* Avviso: piano già attivo (un solo piano alla volta) */}
        {!caricamento && haPianoAttivo && (
          <div className="mb-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
            {t.piani.pianoAttivo}
          </div>
        )}

        {/* Lista piani */}
        {caricamento ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl p-5 animate-pulse h-28" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {piani.map(piano => {
              const isCorrente = pianoUtente?.pianoCorrente?.IDPianoTariffario === piano.IDPianoTariffario;
              return (
                <div
                  key={piano.IDPianoTariffario}
                  className={`bg-white rounded-2xl p-5 shadow-sm border transition-all ${
                    isCorrente
                      ? 'border-brand-300 ring-1 ring-brand-200'
                      : 'border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900">{piano.descrizione}</h3>
                        {isCorrente && (
                          <span className="text-xs font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full">
                            Attivo
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <SpeedIcon />
                        <span className="text-sm text-slate-600">
                          {t.piani.minutiInclusi(piano.minutiInclusi)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-xs text-slate-400">{t.piani.prezzo}</p>
                      <p className="text-xl font-bold text-slate-900">{formatEuro(piano.costo)}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => { setErrore(null); setSuccesso(null); setConferma(piano); }}
                    disabled={haPianoAttivo}
                    className={`mt-4 w-full py-2.5 rounded-xl text-sm font-semibold transition-colors
                      disabled:opacity-40 disabled:cursor-not-allowed ${
                      isCorrente
                        ? 'bg-brand-600 text-white hover:bg-brand-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.piani.acquista}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* UC-11 step 4 – esito transazione */}
      {esitoTx && (
        <div className="fixed inset-0 z-[1200] flex items-end justify-center
                        bg-slate-900/50 backdrop-blur-[2px]">
          <div className="w-full bg-white rounded-t-3xl p-6 shadow-2xl animate-[slideUp_0.25s_ease-out]">
            <div className="flex flex-col items-center text-center mb-5">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mb-3">
                <svg className="w-8 h-8 text-emerald-600" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900">{t.pagamento.esitoTitolo}</h3>
              <p className="text-sm text-slate-500 mt-1">
                {t.pagamento.esitoMsg(esitoTx.importo.toFixed(2), esitoTx.metodoPagamento)}
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl px-4 py-3 mb-5 text-xs text-slate-500 font-mono truncate">
              {t.pagamento.transazione}: {esitoTx.IDTransazione}
            </div>
            <button
              onClick={() => setEsitoTx(null)}
              className="w-full py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 transition-colors"
            >
              {t.piani.annulla.replace('Annulla', 'Chiudi').replace('Cancel', 'Close')}
            </button>
          </div>
          <style>{`@keyframes slideUp { from{transform:translateY(100%)} to{transform:translateY(0)} }`}</style>
        </div>
      )}

      {/* Modale di conferma acquisto (UC-11 step 2) */}
      {conferma && (
        <div className="fixed inset-0 z-[1200] flex items-end justify-center
                        bg-slate-900/50 backdrop-blur-[2px]">
          <div className="w-full bg-white rounded-t-3xl p-6 shadow-2xl
                          animate-[slideUp_0.25s_ease-out]">
            <h3 className="text-lg font-bold text-slate-900 mb-2">{t.piani.conferma}</h3>
            <p className="text-sm text-slate-600 mb-4">
              {t.piani.confermaAcquisto(conferma.descrizione, formatEuro(conferma.costo))}
            </p>
            {/* UC-11 step 2: metodo di pagamento */}
            {pianoUtente?.metodoPagamento && (
              <div className="bg-slate-50 rounded-xl px-4 py-3 mb-5 flex items-center gap-3">
                <svg className="w-5 h-5 text-slate-400 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                  <path fillRule="evenodd"
                    d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z"
                    clipRule="evenodd" />
                </svg>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wide font-semibold">
                    {t.pagamento.metodoDiPagamento}
                  </p>
                  <p className="text-sm text-slate-700 font-medium">
                    {pianoUtente.metodoPagamento}
                  </p>
                </div>
              </div>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => setConferma(null)}
                disabled={acquistando}
                className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-600
                           font-semibold text-sm hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                {t.piani.annulla}
              </button>
              <button
                onClick={handleAcquista}
                disabled={acquistando}
                className="flex-1 py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm
                           hover:bg-brand-700 transition-colors disabled:opacity-60
                           flex items-center justify-center gap-2"
              >
                {acquistando ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    {t.pagamento.elaborazione}
                  </>
                ) : t.piani.acquista}
              </button>
            </div>
          </div>
          <style>{`
            @keyframes slideUp {
              from { transform: translateY(100%); }
              to   { transform: translateY(0); }
            }
          `}</style>
        </div>
      )}
    </div>
  );
}
