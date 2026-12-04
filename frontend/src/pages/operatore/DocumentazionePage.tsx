/**
 * UC-17 EsaminaDocumentazioneMultimediale – pagina Operatore
 *
 * Step 2: lista mezzi con documentazione allegata.
 * Step 4: cliccando un mezzo, si espande il pannello con tutti i documenti (URL).
 * IIN-3: auto-refresh ogni 30s sull'elenco.
 * IQ-2:  multilingua.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

const TIPO_EMOJI: Record<string, string> = { auto: '🚗', bici: '🚲', scooter: '🛵' };
const REFRESH_MS = 30_000;

interface MezzoConDoc {
  IDMezzo:        string;
  tipologia:      string;
  modello:        string;
  targa:          string;
  stato:          string;
  numCorseConDoc: number;
  ultimaCorsa:    string | null;
}

interface DocCorsa {
  IDCorsa:     string;
  inizioCorsa: string;
  fineCorsa:   string | null;
  statoCorsa:  string;
  URLRisorsa:  string;
}

function formatData(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('it-IT', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function DocumentazionePage() {
  const { t } = useI18n();
  const [mezzi,       setMezzi]       = useState<MezzoConDoc[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [selected,    setSelected]    = useState<MezzoConDoc | null>(null);
  const [docs,        setDocs]        = useState<DocCorsa[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchMezzi = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const res = await apiClient.get<{ mezzi: MezzoConDoc[] }>('/documentazione/mezzi');
      setMezzi(res.data.mezzi);
    } catch { /* silenzioso */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMezzi(true);
    timerRef.current = setInterval(() => fetchMezzi(), REFRESH_MS);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [fetchMezzi]);

  const handleSelectMezzo = async (m: MezzoConDoc) => {
    if (selected?.IDMezzo === m.IDMezzo) { setSelected(null); setDocs([]); return; }
    setSelected(m);
    setLoadingDocs(true);
    setDocs([]);
    try {
      const res = await apiClient.get<{ docs: DocCorsa[] }>(`/documentazione/mezzi/${m.IDMezzo}`);
      setDocs(res.data.docs);
    } catch { /* silenzioso */ } finally {
      setLoadingDocs(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">{t.documentazione.titolo}</h1>
        <p className="text-sm text-slate-500 mt-1">{t.documentazione.sottotitolo}</p>
        {!loading && mezzi.length > 0 && (
          <p className="text-xs text-brand-600 font-medium mt-1">
            {t.documentazione.mezziConDoc(mezzi.length)}
          </p>
        )}
      </div>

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
          <div className="text-4xl mb-3">📷</div>
          <p className="text-slate-500 text-sm">{t.documentazione.nessunMezzo}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {mezzi.map(m => {
            const isOpen = selected?.IDMezzo === m.IDMezzo;
            return (
              <div
                key={m.IDMezzo}
                className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-colors ${
                  isOpen ? 'border-brand-300' : 'border-slate-200'
                }`}
              >
                {/* Riga mezzo – cliccabile */}
                <button
                  onClick={() => handleSelectMezzo(m)}
                  className="w-full px-5 py-4 flex items-center gap-4 hover:bg-slate-50 transition-colors text-left"
                >
                  <div className="w-11 h-11 rounded-2xl bg-brand-50 flex items-center justify-center text-xl shrink-0">
                    {TIPO_EMOJI[m.tipologia] ?? '🚗'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-slate-900 text-sm">{m.modello}</span>
                      <span className="text-xs font-mono text-slate-400">{m.targa}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {t.documentazione.corse}: {m.numCorseConDoc}
                      {m.ultimaCorsa && ` · ${t.documentazione.ultimaCorsa}: ${formatData(m.ultimaCorsa)}`}
                    </p>
                  </div>
                  {/* Chevron */}
                  <svg
                    className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    viewBox="0 0 20 20" fill="currentColor"
                  >
                    <path fillRule="evenodd"
                      d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                      clipRule="evenodd" />
                  </svg>
                </button>

                {/* Pannello documentazione espandibile */}
                {isOpen && (
                  <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">
                    {loadingDocs ? (
                      <div className="flex items-center gap-2 text-slate-400 text-sm py-2">
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                        </svg>
                        Caricamento documenti…
                      </div>
                    ) : docs.length === 0 ? (
                      <p className="text-sm text-slate-400 py-2">{t.documentazione.nessunDoc}</p>
                    ) : (
                      <div className="space-y-3">
                        {docs.map((d, i) => (
                          <div key={d.IDCorsa + i}
                               className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-start gap-4">
                            {/* Thumbnail simulata */}
                            <div className="w-16 h-16 rounded-lg bg-slate-100 border border-slate-200 shrink-0
                                            flex items-center justify-center overflow-hidden">
                              <img
                                src={d.URLRisorsa}
                                alt={`doc-${d.IDCorsa}`}
                                className="w-full h-full object-cover"
                                onError={e => {
                                  (e.target as HTMLImageElement).style.display = 'none';
                                  (e.target as HTMLImageElement).parentElement!.innerHTML =
                                    '<span style="font-size:1.5rem">📷</span>';
                                }}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-slate-700 mb-0.5">
                                {t.documentazione.corsa} · {formatData(d.inizioCorsa)}
                              </p>
                              <p className="text-[10px] text-slate-400 truncate mb-2">
                                {d.URLRisorsa}
                              </p>
                              <a
                                href={d.URLRisorsa}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-brand-600
                                           hover:text-brand-700 underline"
                              >
                                {t.documentazione.visualizza}
                                <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
                                  <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z"/>
                                  <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z"/>
                                </svg>
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
