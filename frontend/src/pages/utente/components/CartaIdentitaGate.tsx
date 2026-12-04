/**
 * Gate carta d'identità: se la carta d'identità dell'utente è scaduta/non valida,
 * blocca tutte le schermate dell'app finché l'utente non inserisce una nuova
 * carta d'identità valida (validata dal VALIDATION SERVICE).
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../../i18n';
import { apiClient } from '../../../api/client';

interface DocumentoInfo { codice: string; scadenza: string; statoValidazione: string; valido: boolean; }

export function CartaIdentitaGate() {
  const { t } = useI18n();
  const [bloccato, setBloccato] = useState(false);
  const [codice, setCodice] = useState('');
  const [errore, setErrore] = useState('');
  const [invio, setInvio] = useState(false);

  const verifica = useCallback(() => {
    apiClient.get<{ cartaIdentita: DocumentoInfo | null }>('/profilo')
      .then(r => {
        const ci = r.data.cartaIdentita;
        setBloccato(!!ci && !ci.valido);   // presente ma scaduta/non valida → blocca
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    verifica();
    const id = setInterval(verifica, 30_000);
    return () => clearInterval(id);
  }, [verifica]);

  if (!bloccato) return null;

  const aggiorna = async () => {
    setErrore(''); setInvio(true);
    try {
      await apiClient.put('/profilo/documento', { tipo: 'cartaIdentita', codice: codice.trim() });
      setCodice('');
      verifica();   // se ora valida → si sblocca
    } catch (e: unknown) {
      const c = (e as { response?: { data?: { codice?: string } } })?.response?.data?.codice;
      setErrore(c === 'DOCUMENTO_ESISTENTE' ? t.profilo.erroreDocEsistente : t.profilo.erroreDocNonValido);
    } finally {
      setInvio(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6">
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mb-3 text-2xl">⚠️</div>
          <h2 className="text-lg font-bold text-slate-900">{t.profilo.bloccoTitolo}</h2>
          <p className="text-sm text-slate-500 mt-1">{t.profilo.bloccoMsg}</p>
        </div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">{t.profilo.cartaIdentita}</label>
        <input
          value={codice}
          onChange={e => { setCodice(e.target.value); setErrore(''); }}
          placeholder={t.profilo.inserisciCodice}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm
                     focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        {errore && <p className="text-sm text-red-600 mt-2">{errore}</p>}
        <button
          onClick={aggiorna}
          disabled={invio || !codice.trim()}
          className="w-full mt-4 py-2.5 rounded-lg bg-brand-600 text-white font-semibold text-sm
                     hover:bg-brand-700 disabled:opacity-40 transition-colors"
        >
          {t.profilo.aggiorna}
        </button>
      </div>
    </div>
  );
}
