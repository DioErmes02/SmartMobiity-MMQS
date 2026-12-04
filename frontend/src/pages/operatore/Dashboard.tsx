import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n';
import { useNavigate } from 'react-router-dom';

export function OperatoreDashboard() {
  const { attore, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const operatore = attore as { matricola?: string } | null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-xs font-bold">SM</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Smart Mobility</p>
            <p className="text-xs text-slate-500">{t.ruoli.operatore}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-sm text-slate-600">
            {t.dashboard.benvenuto} · <span className="font-medium">{operatore?.matricola}</span>
          </p>
          <button
            onClick={handleLogout}
            className="text-sm text-slate-500 hover:text-red-600 transition-colors font-medium"
          >
            {t.dashboard.disconnetti}
          </button>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-brand-100 rounded-2xl flex items-center justify-center mx-auto">
            <span className="text-3xl">🛠️</span>
          </div>
          <p className="text-slate-500 text-sm">{t.dashboard.inCostruzione}</p>
        </div>
      </main>
    </div>
  );
}
