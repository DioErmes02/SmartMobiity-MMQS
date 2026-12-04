/**
 * UC-16 AttivaBloccoForzato – pagina Operatore
 *
 * Mostra i mezzi in stato inAnomalia e permette di attivare il blocco forzato
 * (transizione inAnomalia → nonDisponibile).
 * IIN-3: auto-refresh ogni 30s.
 * IQ-2:  multilingua.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

const TIPO_EMOJI: Record<string, string> = { auto: '🚗', bici: '🚲', scooter: '🛵' };
const REFRESH_MS = 30_000;

interface MezzoAnomalia {
  IDMezzo:   string;
  tipologia: string;
  modello:   string;
  targa:     string;
  autonomia: number;
  lat:       number;
  lon:       number;
}

interface ConfirmState {
  mezzo:   MezzoAnomalia;
  loading: boolean;
}

export function BloccoForzatoPage() {
  const { t } = useI18n();
  const [mezzi,    setMezzi]    = useState<MezzoAnomalia[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [toast,    setToast]    = useState<{ tipo: 'ok' | 'err'; msg: string } | null>(null);
  const [confirm,  setConfirm]  = useState<ConfirmState | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetch = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const res = await apiClient.get<{ mezzi: MezzoAnomalia[] }>('/flotta/anomalie');
      setMezzi(res.data.mezzi);
    } catch { /* silenzioso */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch(true);
    timerRef.current = setInterval(() => fetch(), REFRESH_MS);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [fetch]);

  const mostraToast = (tipo: 'ok' | 'err', msg: string) => {
    setToast({ tipo, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const handleConferma = async () => {
    if (!confirm) return;
    setConfirm(prev => prev ? { ...prev, loading: true } : null);
    try {
      await apiClient.patch(`/flotta/${confirm.mezzo.IDMezzo}/blocco`);
      mostraToast('ok', t.bloccoForzato.successoMsg(confirm.mezzo.targa));
      setConfirm(null);
      fetch();
    } catch {
      mostraToast('err', t.bloccoForzato.erroreMsg);
      setConfirm(prev => prev ? { ...prev, loading: false } : null);
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">{t.bloccoForzato.titolo}</h1>
        <p className="text-sm text-slate-500 mt-1">{t.bloccoForzato.sottotitolo}</p>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`mb-4 rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
          toast.tipo === 'ok'
            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
            : 'bg-red-50 border border-red-200 text-red-800'
        }`}>
          <span>{toast.tipo === 'ok' ? '✅' : '⚠️'}</span>
          {toast.msg}
        </div>
      )}

      {/* Lista mezzi in anomalia */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 text-sm gap-2">
          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Caricamento…
        </div>
      ) : mezzi.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <div className="text-4xl mb-3">✅</div>
          <p className="text-slate-500 text-sm">{t.bloccoForzato.nessunAnomalia}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {mezzi.map(m => (
            <div
              key={m.IDMezzo}
              className="bg-white rounded-2xl border border-red-100 shadow-sm px-5 py-4
                         flex items-center gap-4"
            >
              {/* Icona tipologia */}
              <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center text-2xl shrink-0">
                {TIPO_EMOJI[m.tipologia] ?? '🚗'}
              </div>

              {/* Info mezzo */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-slate-900 text-sm">{m.modello}</span>
                  <span className="text-xs font-mono text-slate-400">{m.targa}</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px]
                                   font-bold uppercase tracking-wide bg-red-100 text-red-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    inAnomalia
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {m.lat.toFixed(5)}, {m.lon.toFixed(5)}
                  {m.autonomia > 0 && ` · ${m.autonomia} km`}
                </p>
              </div>

              {/* Azione */}
              <button
                onClick={() => setConfirm({ mezzo: m, loading: false })}
                className="shrink-0 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700
                           text-white text-xs font-semibold transition-colors"
              >
                {t.bloccoForzato.attivaButton}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Dialog di conferma */}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-sm">
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-2xl mb-4">
              🔒
            </div>
            <h2 className="text-base font-bold text-slate-900 mb-2">
              {t.bloccoForzato.confermaTitolo}
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              {t.bloccoForzato.confermaMsg(confirm.mezzo.targa)}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirm(null)}
                disabled={confirm.loading}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600
                           hover:bg-slate-50 text-sm font-medium transition-colors disabled:opacity-40"
              >
                {t.bloccoForzato.confermaAnnulla}
              </button>
              <button
                onClick={handleConferma}
                disabled={confirm.loading}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white
                           text-sm font-semibold transition-colors disabled:opacity-50
                           flex items-center justify-center gap-2"
              >
                {confirm.loading && (
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                )}
                {t.bloccoForzato.confermaOk}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
