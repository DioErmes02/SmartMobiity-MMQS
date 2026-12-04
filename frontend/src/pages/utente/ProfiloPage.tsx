/**
 * Profilo / Documenti e Metodi di Pagamento (Utente)
 *  - Carta d'identità (obbligatoria, aggiornabile alla scadenza)
 *  - Patente (opzionale, abilita auto/scooter)
 *  - Metodi di pagamento (aggiungi, scegli predefinito, rimuovi)
 * I documenti sono validati dal VALIDATION SERVICE lato server.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../i18n';
import { apiClient } from '../../api/client';

interface DocumentoInfo { codice: string; scadenza: string; statoValidazione: string; valido: boolean; }
interface MetodoInfo { id: string; display: string; scadenza: string; predefinito: boolean; valido: boolean; }
interface Profilo { cartaIdentita: DocumentoInfo | null; patente: DocumentoInfo | null; metodiPagamento: MetodoInfo[]; }

function StatoBadge({ doc }: { doc: DocumentoInfo | null }) {
  const { t } = useI18n();
  if (!doc) return <span className="text-xs text-slate-400">{t.profilo.nessunDoc}</span>;
  const label = doc.valido ? t.profilo.statoValido
    : doc.statoValidazione !== 'valido' ? t.profilo.statoNonValido : t.profilo.statoScaduto;
  const cls = doc.valido ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700';
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cls}`}>{label}</span>;
}

export function ProfiloPage() {
  const { t } = useI18n();
  const [profilo, setProfilo] = useState<Profilo | null>(null);
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'err'; testo: string } | null>(null);

  // form documenti
  const [codiceCarta,   setCodiceCarta]   = useState('');
  const [codicePatente, setCodicePatente] = useState('');
  // form metodo pagamento
  const [numeroCarta, setNumeroCarta] = useState('');
  const [scadenza,    setScadenza]    = useState('');

  const carica = useCallback(() => {
    apiClient.get<Profilo>('/profilo').then(r => setProfilo(r.data)).catch(() => {});
  }, []);
  useEffect(() => { carica(); }, [carica]);

  const errMsg = (codice?: string) =>
    codice === 'DOCUMENTO_NON_VALIDO' ? t.profilo.erroreDocNonValido
    : codice === 'DOCUMENTO_ESISTENTE' ? t.profilo.erroreDocEsistente
    : codice === 'METODO_NON_VALIDO'   ? t.profilo.erroreMetodo
    : t.profilo.erroreGenerico;

  const salvaDocumento = async (tipo: 'cartaIdentita' | 'patente', codice: string, reset: () => void) => {
    setMsg(null);
    try {
      await apiClient.put('/profilo/documento', { tipo, codice: codice.trim() });
      reset(); carica();
      setMsg({ tipo: 'ok', testo: t.profilo.salvato });
    } catch (e: unknown) {
      setMsg({ tipo: 'err', testo: errMsg((e as { response?: { data?: { codice?: string } } })?.response?.data?.codice) });
    }
  };

  const aggiungiMetodo = async () => {
    setMsg(null);
    try {
      await apiClient.post('/profilo/metodo-pagamento', { numeroCarta: numeroCarta.trim(), scadenza: scadenza.trim() });
      setNumeroCarta(''); setScadenza(''); carica();
      setMsg({ tipo: 'ok', testo: t.profilo.salvato });
    } catch (e: unknown) {
      setMsg({ tipo: 'err', testo: errMsg((e as { response?: { data?: { codice?: string } } })?.response?.data?.codice) });
    }
  };

  const impostaPredefinito = async (id: string) => { await apiClient.put(`/profilo/metodo-pagamento/${id}/predefinito`); carica(); };
  const rimuoviMetodo      = async (id: string) => { await apiClient.delete(`/profilo/metodo-pagamento/${id}`); carica(); };

  const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';

  return (
    <div className="absolute inset-0 bg-slate-50 overflow-y-auto pt-[52px] pb-20">
      <div className="sticky top-0 z-10 bg-white border-b border-slate-200/80 px-5 pt-14 pb-4 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">{t.profilo.titolo}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t.profilo.sottotitolo}</p>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        {msg && (
          <div className={`rounded-xl px-4 py-3 text-sm border ${
            msg.tipo === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-red-50 border-red-200 text-red-700'}`}>
            {msg.testo}
          </div>
        )}

        {/* Documenti */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">{t.profilo.documenti}</h2>

          {/* Carta d'identità */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-slate-800">🪪 {t.profilo.cartaIdentita}</span>
              <StatoBadge doc={profilo?.cartaIdentita ?? null} />
            </div>
            {profilo?.cartaIdentita && (
              <p className="text-xs text-slate-400 mb-2">
                {profilo.cartaIdentita.codice} · {t.profilo.scadeIl(profilo.cartaIdentita.scadenza)}
              </p>
            )}
            <div className="flex gap-2">
              <input value={codiceCarta} onChange={e => setCodiceCarta(e.target.value)}
                placeholder={t.profilo.inserisciCodice} className={inputCls} />
              <button onClick={() => salvaDocumento('cartaIdentita', codiceCarta, () => setCodiceCarta(''))}
                disabled={!codiceCarta.trim()}
                className="shrink-0 px-4 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-40">
                {profilo?.cartaIdentita ? t.profilo.aggiorna : t.profilo.aggiungi}
              </button>
            </div>
          </div>

          {/* Patente */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-slate-800">🚗 {t.profilo.patente}</span>
              <StatoBadge doc={profilo?.patente ?? null} />
            </div>
            {profilo?.patente && (
              <p className="text-xs text-slate-400 mb-2">
                {profilo.patente.codice} · {t.profilo.scadeIl(profilo.patente.scadenza)}
              </p>
            )}
            <div className="flex gap-2">
              <input value={codicePatente} onChange={e => setCodicePatente(e.target.value)}
                placeholder={t.profilo.inserisciCodice} className={inputCls} />
              <button onClick={() => salvaDocumento('patente', codicePatente, () => setCodicePatente(''))}
                disabled={!codicePatente.trim()}
                className="shrink-0 px-4 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-40">
                {profilo?.patente ? t.profilo.aggiorna : t.profilo.aggiungi}
              </button>
            </div>
          </div>
        </div>

        {/* Metodi di pagamento */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">{t.profilo.metodiPagamento}</h2>

          <div className="space-y-2 mb-4">
            {profilo?.metodiPagamento.length === 0 && (
              <p className="text-sm text-slate-400">{t.profilo.nessunMetodo}</p>
            )}
            {profilo?.metodiPagamento.map(m => (
              <div key={m.id} className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-lg">💳</span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${m.valido ? 'text-slate-800' : 'text-red-600'}`}>{m.display}</p>
                  {!m.valido && <p className="text-[10px] text-red-500">{t.profilo.statoScaduto}</p>}
                </div>
                {m.predefinito ? (
                  <span className="text-[10px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full">
                    {t.profilo.predefinito}
                  </span>
                ) : (
                  <button onClick={() => impostaPredefinito(m.id)}
                    className="text-[11px] text-slate-500 hover:text-brand-700 underline">
                    {t.profilo.impostaPredefinito}
                  </button>
                )}
                <button onClick={() => rimuoviMetodo(m.id)}
                  className="text-[11px] text-slate-400 hover:text-red-600 ml-1">
                  {t.profilo.rimuovi}
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input value={numeroCarta} onChange={e => setNumeroCarta(e.target.value)}
              placeholder={t.profilo.numeroCarta} className={inputCls} inputMode="numeric" />
            <input type="date" value={scadenza} onChange={e => setScadenza(e.target.value)}
              className={`${inputCls} sm:w-44`} />
            <button onClick={aggiungiMetodo} disabled={!numeroCarta.trim() || !scadenza}
              className="shrink-0 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-40">
              {t.profilo.aggiungi}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
