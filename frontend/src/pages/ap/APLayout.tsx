/**
 * Layout dell'area AP – sidebar + header + outlet per le pagine.
 */

import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n';

interface NavItem {
  to:    string;
  end?:  boolean;
  icon:  React.ReactNode;
  label: string;
}

function LeafIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M5.5 16.5a1 1 0 01-1-1c0-3.866 3.134-7 7-7a1 1 0 010 2 5 5 0 00-5 5 1 1 0 01-1 1zM17 3a1 1 0 00-1-1C9.373 2 4 7.373 4 14a1 1 0 102 0c0-5.523 4.477-10 10-10a1 1 0 001-1z"
        clipRule="evenodd" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
    </svg>
  );
}

function MapPinIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
        clipRule="evenodd" />
    </svg>
  );
}

function RoadIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 14a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z"
        clipRule="evenodd" />
    </svg>
  );
}

export function APLayout() {
  const { attore, logout } = useAuth();
  const { t, lingua, setLingua } = useI18n();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const ap = attore as { dipartimento?: string } | null;

  const handleLogout = () => { logout(); navigate('/login'); };

  function ZoneIcon() {
    return (
      <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd"
          d="M4 4a2 2 0 012-2h8a2 2 0 012 2v1h1a1 1 0 110 2h-1v9a2 2 0 01-2 2H6a2 2 0 01-2-2V7H3a1 1 0 110-2h1V4zm3 3a1 1 0 00-1 1v7a1 1 0 102 0V8a1 1 0 00-1-1zm4 0a1 1 0 00-1 1v7a1 1 0 102 0V8a1 1 0 00-1-1z"
          clipRule="evenodd" />
      </svg>
    );
  }

  const navItems: NavItem[] = [
    { to: '/ap/co2',    icon: <LeafIcon />,   label: t.ap.co2.titolo       },
    { to: '/ap/corse',  icon: <ChartIcon />,  label: t.ap.corse.titolo     },
    { to: '/ap/punti',  icon: <MapPinIcon />, label: t.ap.punti.titolo     },
    { to: '/ap/tratte', icon: <RoadIcon />,   label: t.ap.tratte.titolo    },
    { to: '/ap/zone',   icon: <ZoneIcon />,   label: t.zone.titoloCritiche },
  ];

  return (
    <div className="h-screen overflow-hidden bg-slate-50 flex flex-col">

      {/* ── Header ─────────────────────────────────────────── */}
      <header className="shrink-0 z-50 bg-white border-b border-slate-200
                         px-4 sm:px-6 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          {/* Logo */}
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
            <p className="text-xs text-slate-500 mt-0.5">{t.ruoli.ap}</p>
          </div>
        </div>

        {/* Nav tabs – desktop */}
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
          {/* Language switcher */}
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
            {ap?.dipartimento}
          </span>

          <button
            onClick={handleLogout}
            className="text-xs font-medium text-slate-500 hover:text-red-600 transition-colors
                       px-2 py-1 hidden sm:block"
          >
            {t.dashboard.disconnetti}
          </button>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="md:hidden w-8 h-8 flex items-center justify-center rounded-lg
                       bg-slate-100 text-slate-600"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-1">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100'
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

      {/* ── Content ────────────────────────────────────────── */}
      <main className="flex-1 min-h-0 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
