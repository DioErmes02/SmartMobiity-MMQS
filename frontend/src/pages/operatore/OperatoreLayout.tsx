import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n';

function ZoneIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
        clipRule="evenodd" />
    </svg>
  );
}

function DensitaIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M3 3a1 1 0 000 2h11a1 1 0 100-2H3zM3 7a1 1 0 000 2h7a1 1 0 100-2H3zM3 11a1 1 0 100 2h4a1 1 0 100-2H3zM15 11a1 1 0 10-2 0v4.586l-1.293-1.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L15 15.586V11z" />
    </svg>
  );
}

function FlottaIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
      <path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1v-1h3.05a2.5 2.5 0 014.9 0H19a1 1 0 001-1v-2a4 4 0 00-4-4h-3V5a1 1 0 00-1-1H3z" />
    </svg>
  );
}

function TimerIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
        clipRule="evenodd" />
    </svg>
  );
}

function SegnalazioniIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
        clipRule="evenodd" />
    </svg>
  );
}

function BloccoIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
        clipRule="evenodd" />
    </svg>
  );
}

function DocIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
        clipRule="evenodd" />
    </svg>
  );
}

export function OperatoreLayout() {
  const { attore, logout } = useAuth();
  const { t, lingua, setLingua } = useI18n();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const op = attore as { matricola?: string } | null;
  const handleLogout = () => { logout(); navigate('/login'); };

  const navItems = [
    { to: '/operatore/zone',          icon: <ZoneIcon />,         label: t.zone.titoloDesignate    },
    { to: '/operatore/densita',       icon: <DensitaIcon />,      label: t.densita.titolo          },
    { to: '/operatore/flotta',        icon: <FlottaIcon />,       label: t.flotta.titolo           },
    { to: '/operatore/tempi',         icon: <TimerIcon />,        label: t.tempiServizio.titolo    },
    { to: '/operatore/segnalazioni',  icon: <SegnalazioniIcon />, label: t.segnalazioniOP.titolo   },
    { to: '/operatore/blocco',        icon: <BloccoIcon />,       label: t.bloccoForzato.titolo    },
    { to: '/operatore/documentazione',icon: <DocIcon />,          label: t.documentazione.titolo   },
  ];

  return (
    <div className="h-screen overflow-hidden bg-slate-50 flex flex-col">
      <header className="shrink-0 z-50 bg-white border-b border-slate-200
                         px-4 sm:px-6 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center shrink-0">
            <svg viewBox="0 0 40 40" fill="none" className="w-5 h-5">
              <circle cx="20" cy="20" r="17" stroke="white" strokeWidth="3" />
              <path d="M10 24c0-2 1.5-3.5 3.5-3.5S17 22 17 24M23 24c0-2 1.5-3.5 3.5-3.5S30 22 30 24"
                    stroke="white" strokeWidth="2" strokeLinecap="round" />
              <path d="M10 24h20M13 20.5l2-5h10l2 5"
                    stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-900 leading-none">Smart Mobility</p>
            <p className="text-xs text-slate-500 mt-0.5">{t.ruoli.operatore}</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
            {(['it', 'en'] as const).map(l => (
              <button
                key={l}
                onClick={() => setLingua(l)}
                className={`px-2 py-1 rounded-md text-xs font-semibold uppercase tracking-wide transition-all ${
                  lingua === l ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <span className="text-sm text-slate-600 hidden sm:block font-medium">
            {op?.matricola}
          </span>

          <button
            onClick={handleLogout}
            className="text-xs font-medium text-slate-500 hover:text-red-600 transition-colors
                       px-2 py-1 hidden sm:block"
          >
            {t.dashboard.disconnetti}
          </button>

          <button
            onClick={() => setMenuOpen(o => !o)}
            className="md:hidden w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-600"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-1">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
          <button
            onClick={handleLogout}
            className="w-full text-left px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-xl"
          >
            {t.dashboard.disconnetti}
          </button>
        </div>
      )}

      <main className="flex-1 min-h-0 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
