import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { useI18n } from '../../../i18n';
import { apiClient } from '../../../api/client';

/**
 * Header dell'area Utente: logo + ruolo, selettore lingua IT/EN (IQ-2),
 * saluto, saldo credito bonus e logout. Condiviso da tutte le pagine.
 */
export function TopBar() {
  const { t, lingua, setLingua } = useI18n();
  const { attore, logout } = useAuth();
  const navigate = useNavigate();

  const utente = attore as { nome?: string; cognome?: string; saldoCreditoBonus?: number } | null;
  const nome   = `${utente?.nome ?? ''} ${utente?.cognome ?? ''}`.trim();

  const [saldoBonus, setSaldoBonus] = useState<number>(utente?.saldoCreditoBonus ?? 0);

  // Aggiorna saldo bonus (può cambiare dopo le corse)
  const aggiornaSaldo = useCallback(() => {
    apiClient.get<{ saldoCreditoBonus: number }>('/piani/utente')
      .then(r => setSaldoBonus(r.data.saldoCreditoBonus ?? 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    aggiornaSaldo();
    const id = setInterval(aggiornaSaldo, 30_000);
    return () => clearInterval(id);
  }, [aggiornaSaldo]);

  const onLogout = () => { logout(); navigate('/login'); };

  return (
    <header className="absolute top-0 left-0 right-0 z-[1001]
                       bg-white/90 backdrop-blur-md border-b border-slate-200/60
                       px-5 py-3 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 bg-brand-600 rounded-lg flex items-center justify-center shrink-0">
          <svg viewBox="0 0 40 40" fill="none" className="w-4 h-4">
            <circle cx="20" cy="20" r="17" stroke="white" strokeWidth="3" />
            <path d="M10 24c0-2 1.5-3.5 3.5-3.5S17 22 17 24M23 24c0-2 1.5-3.5 3.5-3.5S30 22 30 24"
                  stroke="white" strokeWidth="2" strokeLinecap="round" />
            <path d="M10 24h20M13 20.5l2-5h10l2 5"
                  stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="13.5" cy="25.5" r="1.5" fill="white" />
            <circle cx="26.5" cy="25.5" r="1.5" fill="white" />
          </svg>
        </div>
        <div className="leading-tight">
          <span className="block font-semibold text-slate-900 text-sm">Smart Mobility</span>
          <span className="block text-[11px] text-slate-400">{t.ruoli.utente}</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
          {(['it', 'en'] as const).map(l => (
            <button
              key={l}
              onClick={() => setLingua(l)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wide transition-all ${
                lingua === l ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <span className="text-sm text-slate-600 hidden sm:block">
          {t.dashboard.benvenuto}, <span className="font-medium">{nome}</span>
        </span>
        {/* Profilo / Documenti e metodi di pagamento */}
        <button
          onClick={() => navigate('/utente/profilo')}
          className="hidden sm:inline-flex items-center gap-1 bg-slate-100 border border-slate-200
                     text-slate-600 text-xs font-semibold rounded-full px-2.5 py-1
                     hover:border-brand-300 hover:text-brand-700 transition-colors"
          title={t.profilo.titolo}
        >
          {t.profilo.titolo}
        </button>
        {/* Saldo credito bonus */}
        <span className="hidden sm:inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200
                         text-emerald-700 text-xs font-semibold rounded-full px-2.5 py-1"
              title={t.percorso.creditiBonus}>
          <span>⭐</span>
          € {saldoBonus.toFixed(2)}
        </span>
        <button
          onClick={onLogout}
          className="text-xs font-medium text-slate-500 hover:text-red-600 transition-colors px-2 py-1"
        >
          {t.dashboard.disconnetti}
        </button>
      </div>
    </header>
  );
}
