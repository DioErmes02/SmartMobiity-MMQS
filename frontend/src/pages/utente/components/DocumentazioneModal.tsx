/**
 * UC-8 EffettuaCorsa – step 2-4
 * L'Utente allega la documentazione multimediale del mezzo prima dell'avvio.
 * Simulazione: genera un URL stub (nessun server di upload reale).
 */

import React, { useState } from 'react';
import { useI18n } from '../../../i18n';

interface Props {
  modello:   string;
  targa:     string;
  tipologia: string;
  onConferma:(urlDocumentazione: string) => Promise<void>;
  onAnnulla: () => void;
}

const TIPO_EMOJI: Record<string, string> = {
  auto: '🚗', bici: '🚲', scooter: '🛵',
};

export function DocumentazioneModal({ modello, targa, tipologia, onConferma, onAnnulla }: Props) {
  const { t } = useI18n();
  const [foto,     setFoto]     = useState<string | null>(null);
  const [avviando, setAvviando] = useState(false);

  const scattaFoto = () => {
    // Stub: genera URL simbolico con timestamp
    const ts  = Date.now();
    const url = `https://media.smartmobility.zoo/corsa/${ts}.jpg`;
    setFoto(url);
  };

  const handleAvvia = async () => {
    if (!foto) return;
    setAvviando(true);
    try {
      await onConferma(foto);
    } finally {
      setAvviando(false);
    }
  };

  return (
    <div className="absolute inset-0 z-[1200] flex flex-col items-center justify-end
                    bg-slate-900/60 backdrop-blur-[3px]">
      <div className="w-full bg-white rounded-t-3xl shadow-2xl px-6 pt-6 pb-10
                      animate-[slideUp_0.3s_ease-out]">

        {/* Intestazione */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center text-2xl">
            {TIPO_EMOJI[tipologia] ?? '🚗'}
          </div>
          <div>
            <p className="text-xs font-semibold text-brand-600 uppercase tracking-wide">
              {t.corsa.documentazione.titolo}
            </p>
            <h2 className="text-lg font-semibold text-slate-900">{modello}</h2>
            <p className="text-sm text-slate-500">{targa}</p>
          </div>
        </div>

        {/* Istruzioni */}
        <p className="text-sm text-slate-600 mb-5 leading-relaxed">
          {t.corsa.documentazione.istruzioni}
        </p>

        {/* Area foto */}
        {!foto ? (
          <button
            onClick={scattaFoto}
            className="w-full h-36 rounded-2xl border-2 border-dashed border-slate-300
                       bg-slate-50 hover:bg-slate-100 hover:border-brand-400 transition-all
                       flex flex-col items-center justify-center gap-3 group"
          >
            <div className="w-12 h-12 rounded-full bg-white border border-slate-200 shadow-sm
                            flex items-center justify-center group-hover:border-brand-300 transition-colors">
              <svg className="w-6 h-6 text-slate-400 group-hover:text-brand-500 transition-colors"
                   viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-500 group-hover:text-brand-600 transition-colors">
              {t.corsa.documentazione.scattaFoto}
            </p>
          </button>
        ) : (
          <div className="relative w-full h-36 rounded-2xl bg-emerald-50 border border-emerald-200
                          flex flex-col items-center justify-center gap-2">
            <svg className="w-10 h-10 text-emerald-500" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd" />
            </svg>
            <p className="text-sm font-semibold text-emerald-700">{t.corsa.documentazione.fotoAllegata}</p>
            <button
              onClick={() => setFoto(null)}
              className="text-xs text-emerald-500 hover:text-emerald-700 underline"
            >
              {t.corsa.documentazione.rifai}
            </button>
          </div>
        )}

        {/* Azioni */}
        <div className="flex flex-col gap-3 mt-5">
          <button
            onClick={handleAvvia}
            disabled={!foto || avviando}
            className="w-full py-3.5 rounded-xl bg-brand-600 text-white font-semibold text-sm
                       hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed
                       transition-colors flex items-center justify-center gap-2"
          >
            {avviando ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                  clipRule="evenodd" />
              </svg>
            )}
            {avviando ? t.corsa.documentazione.avvioInCorso : t.corsa.documentazione.avvia}
          </button>

          <button
            onClick={onAnnulla}
            disabled={avviando}
            className="w-full py-3 rounded-xl border border-slate-200 text-slate-600
                       hover:bg-slate-50 font-medium text-sm transition-colors disabled:opacity-40"
          >
            {t.corsa.documentazione.annulla}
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
