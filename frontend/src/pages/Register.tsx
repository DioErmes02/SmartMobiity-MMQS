import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, type Ruolo } from '../contexts/AuthContext';
import { useI18n, type Lingua } from '../i18n';
import { apiClient } from '../api/client';

function IconMobility() {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-7 h-7">
      <circle cx="20" cy="20" r="18" stroke="white" strokeWidth="2.5" />
      <path d="M10 24c0-2 1.5-3.5 3.5-3.5S17 22 17 24M23 24c0-2 1.5-3.5 3.5-3.5S30 22 30 24"
        stroke="white" strokeWidth="2" strokeLinecap="round" />
      <path d="M10 24h20M13 20.5l2-5h10l2 5"
        stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="13.5" cy="25.5" r="1.5" fill="white" />
      <circle cx="26.5" cy="25.5" r="1.5" fill="white" />
    </svg>
  );
}

function LanguageSwitcher() {
  const { lingua, setLingua } = useI18n();
  const lingue: Lingua[] = ['it', 'en'];
  return (
    <div className="flex gap-1 bg-white/70 backdrop-blur-sm rounded-lg border border-slate-200 p-1 shadow-sm">
      {lingue.map(l => (
        <button key={l} onClick={() => setLingua(l)}
          className={`px-3 py-1 rounded-md text-xs font-semibold tracking-wide uppercase transition-all duration-150 ${
            lingua === l ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
          }`}>
          {l}
        </button>
      ))}
    </div>
  );
}

const RUOLO_EMOJI: Record<Ruolo, string> = { utente: '🧍', operatore: '🛠️', ap: '🏛️' };

export function Register() {
  const [ruolo,    setRuolo]    = useState<Ruolo | null>(null);
  // Campi (in base al ruolo)
  const [nome,     setNome]     = useState('');
  const [cognome,  setCognome]  = useState('');
  const [email,    setEmail]    = useState('');
  const [cartaIdentita, setCartaIdentita] = useState('');
  const [matricola,setMatricola]= useState('');
  const [dipartimento, setDipartimento] = useState('');
  const [password, setPassword] = useState('');
  const [errore,   setErrore]   = useState('');
  const [caricamento, setCaricamento] = useState(false);

  const { login } = useAuth();
  const { t }     = useI18n();
  const navigate  = useNavigate();

  const resetCampi = () => {
    setNome(''); setCognome(''); setEmail(''); setCartaIdentita(''); setMatricola(''); setDipartimento(''); setPassword(''); setErrore('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruolo) return;
    setErrore('');
    if (password.length < 6) { setErrore(t.registrazione.errorePassword); return; }
    setCaricamento(true);
    try {
      const payload: Record<string, unknown> = { ruolo, password };
      if (ruolo === 'utente')    Object.assign(payload, { nome: nome.trim(), cognome: cognome.trim(), email: email.trim(), cartaIdentita: cartaIdentita.trim() });
      if (ruolo === 'operatore') Object.assign(payload, { matricola: matricola.trim() });
      if (ruolo === 'ap')        Object.assign(payload, { dipartimento: dipartimento.trim() });

      const res = await apiClient.post<{ token: string; ruolo: Ruolo; attore: Record<string, unknown> }>(
        '/accesso/registrati', payload,
      );
      login(res.data.token, res.data.ruolo, res.data.attore);
      navigate(res.data.ruolo === 'utente' ? '/utente' : res.data.ruolo === 'operatore' ? '/operatore' : '/ap');
    } catch (err: unknown) {
      const codice = (err as { response?: { data?: { codice?: string } } })?.response?.data?.codice;
      setErrore(
        codice === 'EMAIL_ESISTENTE'        ? t.registrazione.erroreEmail
        : codice === 'MATRICOLA_ESISTENTE'   ? t.registrazione.erroreMatricola
        : codice === 'DIPARTIMENTO_ESISTENTE'? t.registrazione.erroreDipartimento
        : codice === 'DOCUMENTO_ESISTENTE'   ? t.registrazione.erroreDocEsistente
        : codice === 'DOCUMENTO_NON_VALIDO'  ? t.registrazione.erroreDocNonValido
        : codice === 'PASSWORD_DEBOLE'       ? t.registrazione.errorePassword
        : t.registrazione.erroreGenerico,
      );
    } finally {
      setCaricamento(false);
    }
  };

  const inputCls = `w-full px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400
                    border border-slate-300 rounded-lg bg-white
                    focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent
                    transition-shadow duration-150`;

  const valido =
    ruolo === 'utente'    ? nome && cognome && email && cartaIdentita && password
    : ruolo === 'operatore' ? matricola && password
    : ruolo === 'ap'        ? dipartimento && password
    : false;

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-slate-50 to-slate-100 flex flex-col items-center justify-center p-4 relative">
      <div className="absolute top-5 right-5"><LanguageSwitcher /></div>

      <div className="mb-8 flex flex-col items-center gap-3 select-none">
        <div className="w-14 h-14 bg-brand-600 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-600/25">
          <IconMobility />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Smart Mobility</h1>
          <p className="text-sm text-slate-500 font-medium mt-0.5">Zootropolis</p>
        </div>
      </div>

      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-slate-200/80 px-8 py-8">

        {/* ── Step 1: scelta ruolo ── */}
        {!ruolo && (
          <>
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-slate-900">{t.registrazione.scegliRuolo}</h2>
              <p className="text-sm text-slate-500 mt-1">{t.registrazione.scegliRuoloSub}</p>
            </div>
            <div className="space-y-2.5">
              {(['utente', 'operatore', 'ap'] as Ruolo[]).map(r => (
                <button key={r} onClick={() => { resetCampi(); setRuolo(r); }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border border-slate-200
                             bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50
                             font-medium text-sm transition-colors text-left">
                  <span className="text-xl">{RUOLO_EMOJI[r]}</span>
                  {t.ruoli[r]}
                </button>
              ))}
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <p className="text-sm text-slate-500 mb-2">{t.registrazione.haiAccount}</p>
              <button type="button" onClick={() => navigate('/login')}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold
                           text-brand-700 border border-brand-600 hover:bg-brand-50 transition-colors duration-150">
                {t.registrazione.accedi}
              </button>
            </div>
          </>
        )}

        {/* ── Step 2: form in base al ruolo ── */}
        {ruolo && (
          <>
            <div className="mb-6 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">{t.registrazione.titolo}</h2>
                <p className="text-sm text-slate-500 mt-1">
                  {RUOLO_EMOJI[ruolo]} {t.ruoli[ruolo]}
                </p>
              </div>
              <button onClick={() => setRuolo(null)}
                className="text-xs font-medium text-slate-400 hover:text-slate-600 shrink-0 mt-1">
                {t.registrazione.cambiaRuolo}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {ruolo === 'utente' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-slate-700">{t.registrazione.nome}</label>
                      <input type="text" required value={nome} onChange={e => { setNome(e.target.value); setErrore(''); }} className={inputCls} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-slate-700">{t.registrazione.cognome}</label>
                      <input type="text" required value={cognome} onChange={e => { setCognome(e.target.value); setErrore(''); }} className={inputCls} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-700">{t.registrazione.email}</label>
                    <input type="email" autoComplete="email" required value={email}
                      onChange={e => { setEmail(e.target.value); setErrore(''); }} className={inputCls}
                      placeholder="es. mario@zootropolis.it" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-700">{t.registrazione.cartaIdentita}</label>
                    <input type="text" required value={cartaIdentita}
                      onChange={e => { setCartaIdentita(e.target.value); setErrore(''); }} className={inputCls}
                      placeholder="es. CA1234567" />
                    <p className="text-xs text-slate-400">{t.registrazione.cartaIdentitaHint}</p>
                  </div>
                </>
              )}

              {ruolo === 'operatore' && (
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">{t.registrazione.matricola}</label>
                  <input type="text" required value={matricola}
                    onChange={e => { setMatricola(e.target.value); setErrore(''); }} className={inputCls}
                    placeholder="es. OP001" />
                </div>
              )}

              {ruolo === 'ap' && (
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">{t.registrazione.dipartimento}</label>
                  <input type="text" required value={dipartimento}
                    onChange={e => { setDipartimento(e.target.value); setErrore(''); }} className={inputCls}
                    placeholder="es. Mobilità Sostenibile" />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">{t.registrazione.password}</label>
                <input type="password" autoComplete="new-password" required value={password}
                  onChange={e => { setPassword(e.target.value); setErrore(''); }} className={inputCls}
                  placeholder="••••••••" />
                <p className="text-xs text-slate-400">{t.registrazione.passwordHint}</p>
              </div>

              {errore && (
                <div className="text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-3 text-sm">
                  {errore}
                </div>
              )}

              <button type="submit" disabled={caricamento || !valido}
                className="w-full mt-2 py-2.5 px-4 rounded-lg text-sm font-semibold text-white
                           bg-brand-600 hover:bg-brand-700 active:bg-brand-800
                           disabled:opacity-50 disabled:cursor-not-allowed
                           transition-all duration-150 shadow-sm shadow-brand-600/20">
                {caricamento ? t.registrazione.caricamento : t.registrazione.registrati}
              </button>
            </form>
          </>
        )}
      </div>

      <p className="mt-6 text-xs text-slate-400 text-center select-none">
        © {new Date().getFullYear()} Smart Mobility · Comune di Zootropolis
      </p>
    </div>
  );
}
