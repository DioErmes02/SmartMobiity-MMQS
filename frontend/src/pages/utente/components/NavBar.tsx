import React, { useState, useEffect, useCallback } from 'react';
import { NavLink } from 'react-router-dom';
import { useI18n } from '../../../i18n';
import { apiClient } from '../../../api/client';

function MapIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M12 1.586l-4 4v12.828l4-4V1.586zM3.707 3.293A1 1 0 002 4v10a1 1 0 00.293.707L6 18.414V5.586L3.707 3.293zM17.707 5.293L14 1.586v12.828l2.293 2.293A1 1 0 0018 16V6a1 1 0 00-.293-.707z"
        clipRule="evenodd" />
    </svg>
  );
}

function RouteIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M5 3a2 2 0 100 4 2 2 0 000-4zm0 1.5a.5.5 0 110 1 .5.5 0 010-1zM15 13a2 2 0 100 4 2 2 0 000-4zm0 1.5a.5.5 0 110 1 .5.5 0 010-1z"
        clipRule="evenodd" />
      <path d="M5 7v3a3 3 0 003 3h4a1 1 0 010 2H8a5 5 0 01-5-5V7h2z" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
        clipRule="evenodd" />
    </svg>
  );
}

function PlansIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" />
    </svg>
  );
}

function ReportIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd"
        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
        clipRule="evenodd" />
    </svg>
  );
}

function BellIcon({ badge }: { badge: number }) {
  return (
    <div className="relative inline-flex">
      <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
      </svg>
      {badge > 0 && (
        <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-bold
                         min-w-[14px] h-[14px] rounded-full flex items-center justify-center px-0.5">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </div>
  );
}

export function NavBar() {
  const { t } = useI18n();
  const [nonLette, setNonLette] = useState(0);

  const aggiornaBadge = useCallback(() => {
    apiClient.get<{ notifiche: { letta: boolean }[] }>('/avvisi/notifiche')
      .then(r => setNonLette(r.data.notifiche.filter(n => !n.letta).length))
      .catch(() => {});
  }, []);

  useEffect(() => {
    aggiornaBadge();
    const id = setInterval(aggiornaBadge, 30_000);
    return () => clearInterval(id);
  }, [aggiornaBadge]);

  const items = [
    { to: '/utente',              end: true, icon: <MapIcon />,             label: 'Mappa'              },
    { to: '/utente/percorso',                icon: <RouteIcon />,           label: t.percorso.trovapercorso },
    { to: '/utente/prenota',                 icon: <BookIcon />,            label: t.prenotazione.titoloPagina },
    { to: '/utente/piani',                   icon: <PlansIcon />,           label: t.piani.titolo       },
    { to: '/utente/segnalazione',            icon: <ReportIcon />,          label: t.segnalazione.titolo},
    { to: '/utente/avvisi',                  icon: <BellIcon badge={nonLette} />, label: t.avvisi.titolo },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-[1050]
                 bg-white/95 backdrop-blur-md border-t border-slate-200/80
                 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="flex items-stretch h-16">
        {items.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-1 text-xs font-medium
               transition-colors relative ${
                isActive
                  ? 'text-brand-600'
                  : 'text-slate-400 hover:text-slate-600'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-brand-600" />
                )}
                <span className={`transition-transform ${isActive ? 'scale-110' : ''}`}>
                  {item.icon}
                </span>
                <span className="leading-none">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
