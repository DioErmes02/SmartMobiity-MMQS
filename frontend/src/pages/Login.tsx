import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, type Ruolo } from '../contexts/AuthContext';
import { useI18n, type Lingua } from '../i18n';
import { apiClient } from '../api/client';

// ── Icone inline (no dipendenze esterne) ─────────────────────

function IconMobility() {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-7 h-7">
      <circle cx="20" cy="20" r="18" stroke="white" strokeWidth="2.5" />
      <path
        d="M10 24c0-2 1.5-3.5 3.5-3.5S17 22 17 24M23 24c0-2 1.5-3.5 3.5-3.5S30 22 30 24"
        stroke="white" strokeWidth="2" strokeLinecap="round"
      />
      <path
        d="M10 24h20M13 20.5l2-5h10l2 5"
        stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      />
      <circle cx="13.5" cy="25.5" r="1.5" fill="white" />
      <circle cx="26.5" cy="25.5" r="1.5" fill="white" />
    </svg>
  );
}

function IconAlert() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function IconEye({ visible }: { visible: boolean }) {
  return visible ? (
    <svg className="w-4.5 h-4.5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
      <path fillRule="evenodd"
        d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
        clipRule="evenodd"
      />
    </svg>
  ) : (
    <svg className="w-4.5 h-4.5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z"
        clipRule="evenodd"
      />
      <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.064 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
    </svg>
  );
}

// ── Selettore lingua (IQ-2) ───────────────────────────────────

function LanguageSwitcher() {
  const { lingua, setLingua } = useI18n();
  const lingue: Lingua[] = ['it', 'en'];

  return (
    <div className="flex gap-1 bg-white/70 backdrop-blur-sm rounded-lg border border-slate-200 p-1 shadow-sm">
      {lingue.map(l => (
        <button
          key={l}
          onClick={() => setLingua(l)}
          className={`px-3 py-1 rounded-md text-xs font-semibold tracking-wide uppercase transition-all duration-150 ${
            lingua === l
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

// ── Componente principale ─────────────────────────────────────

export function Login() {
  const [identificatore, setIdentificatore] = useState('');
  const [password,       setPassword]       = useState('');
  const [mostraPassword, setMostraPassword] = useState(false);
  const [errore,         setErrore]         = useState('');
  const [caricamento,    setCaricamento]    = useState(false);

  const { login }   = useAuth();
  const { t }       = useI18n();
  const navigate    = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrore('');
    setCaricamento(true);

    try {
      const res = await apiClient.post<{
        token:  string;
        ruolo:  Ruolo;
        attore: Record<string, unknown>;
      }>('/accesso/login', { identificatore: identificatore.trim(), password });

      const { token, ruolo, attore } = res.data;
      login(token, ruolo, attore);

      if (ruolo === 'utente')    navigate('/utente');
      else if (ruolo === 'operatore') navigate('/operatore');
      else                            navigate('/ap');

    } catch (err: unknown) {
      const status = (err as { response?: { status: number } })?.response?.status;
      setErrore(status === 401 ? t.login.erroreCredenziali : t.login.erroreServer);
    } finally {
      setCaricamento(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-slate-50 to-slate-100 flex flex-col items-center justify-center p-4 relative">

      {/* Selettore lingua – top-right (IQ-2) */}
      <div className="absolute top-5 right-5">
        <LanguageSwitcher />
      </div>

      {/* Brand */}
      <div className="mb-8 flex flex-col items-center gap-3 select-none">
        <div className="w-14 h-14 bg-brand-600 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-600/25">
          <IconMobility />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Smart Mobility</h1>
          <p className="text-sm text-slate-500 font-medium mt-0.5">Zootropolis</p>
        </div>
      </div>

      {/* Card login */}
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-slate-200/80 px-8 py-8">

        <div className="mb-6">
          <h2 className="text-xl font-semibold text-slate-900">{t.login.titolo}</h2>
          <p className="text-sm text-slate-500 mt-1">{t.login.sottotitolo}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Campo identificatore */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              {t.login.identificatore}
            </label>
            <input
              type="text"
              autoComplete="username"
              required
              value={identificatore}
              onChange={e => { setIdentificatore(e.target.value); setErrore(''); }}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400
                         border border-slate-300 rounded-lg bg-white
                         focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent
                         transition-shadow duration-150"
              placeholder="es. mario@zootropolis.it"
            />
          </div>

          {/* Campo password */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              {t.login.password}
            </label>
            <div className="relative">
              <input
                type={mostraPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={e => { setPassword(e.target.value); setErrore(''); }}
                className="w-full px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder-slate-400
                           border border-slate-300 rounded-lg bg-white
                           focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent
                           transition-shadow duration-150"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setMostraPassword(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                tabIndex={-1}
              >
                <IconEye visible={mostraPassword} />
              </button>
            </div>
          </div>

          {/* Messaggio errore – step 4.1 del caso d'uso */}
          {errore && (
            <div className="flex items-start gap-2.5 text-red-600 bg-red-50 border border-red-200
                            rounded-lg px-3.5 py-3 text-sm animate-[fadeIn_0.15s_ease]">
              <IconAlert />
              <span>{errore}</span>
            </div>
          )}

          {/* Pulsante accedi */}
          <button
            type="submit"
            disabled={caricamento || !identificatore || !password}
            className="w-full mt-2 py-2.5 px-4 rounded-lg text-sm font-semibold text-white
                       bg-brand-600 hover:bg-brand-700 active:bg-brand-800
                       disabled:opacity-50 disabled:cursor-not-allowed
                       transition-all duration-150 shadow-sm shadow-brand-600/20"
          >
            {caricamento ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {t.login.caricamento}
              </span>
            ) : t.login.accedi}
          </button>

        </form>

        {/* Registrazione */}
        <div className="mt-6 pt-5 border-t border-slate-100 text-center">
          <p className="text-sm text-slate-500 mb-2">{t.login.noAccount}</p>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold
                       text-brand-700 border border-brand-600 hover:bg-brand-50
                       transition-colors duration-150"
          >
            {t.login.registrati}
          </button>
        </div>
      </div>

      {/* Footer */}
      <p className="mt-6 text-xs text-slate-400 text-center select-none">
        © {new Date().getFullYear()} Smart Mobility · Comune di Zootropolis
      </p>
    </div>
  );
}
