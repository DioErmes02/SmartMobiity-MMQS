/**
 * UC-4 ImpostaAvvisoDisponibilita – area Utente
 *
 * L'utente vede le zone designate sulla mappa, si iscrive/disiscrive,
 * e consulta le proprie notifiche di disponibilità.
 * IQ-2: multilingua.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Polygon, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { apiClient } from '../../api/client';
import { useI18n } from '../../i18n';

interface ZonaInteresse {
  IDZona:        string;
  nome:          string;
  tipo:          string;
  coordinateWkt: string;
}

interface NotificaRow {
  IDNotifica: string;
  messaggio:  string;
  letta:      boolean;
  creata:     string;
  IDZona:     string | null;
  nomeZona:   string | null;
}

const CENTER: [number, number] = [45.4654, 9.1866];

function parseWkt(wkt: string): [number, number][] {
  const match = wkt.match(/POLYGON\(\((.+?)\)\)/);
  if (!match) return [];
  return match[1].split(',').map(pair => {
    const [lonStr, latStr] = pair.trim().split(' ');
    return [parseFloat(latStr), parseFloat(lonStr)];
  });
}

function formatData(iso: string) {
  return new Date(iso).toLocaleString('it-IT', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function AvvisiPage() {
  const { t } = useI18n();

  const [zone,       setZone]       = useState<ZonaInteresse[]>([]);
  const [iscrizioni, setIscrizioni] = useState<Set<string>>(new Set());
  const [notifiche,  setNotifiche]  = useState<NotificaRow[]>([]);
  const [toggling,   setToggling]   = useState<string | null>(null);
  const [tab,        setTab]        = useState<'mappa' | 'notifiche'>('mappa');

  const caricaDati = useCallback(async () => {
    const [rZone, rIscr, rNotif] = await Promise.all([
      apiClient.get<{ zone: ZonaInteresse[] }>('/avvisi/zone'),
      apiClient.get<{ zone: ZonaInteresse[] }>('/avvisi/iscrizioni'),
      apiClient.get<{ notifiche: NotificaRow[] }>('/avvisi/notifiche'),
    ]);
    setZone(rZone.data.zone);
    setIscrizioni(new Set(rIscr.data.zone.map(z => z.IDZona)));
    setNotifiche(rNotif.data.notifiche);
  }, []);

  useEffect(() => { caricaDati(); }, [caricaDati]);

  const toggleIscrizione = async (IDZona: string) => {
    setToggling(IDZona);
    try {
      if (iscrizioni.has(IDZona)) {
        await apiClient.delete(`/avvisi/zone/${IDZona}`);
        setIscrizioni(prev => { const s = new Set(prev); s.delete(IDZona); return s; });
      } else {
        await apiClient.post(`/avvisi/zone/${IDZona}`, {});
        setIscrizioni(prev => new Set([...prev, IDZona]));
      }
    } catch {
      // silent fail
    } finally {
      setToggling(null);
    }
  };

  const segnaLetta = async (IDNotifica: string) => {
    await apiClient.patch(`/avvisi/notifiche/${IDNotifica}/letta`, {});
    setNotifiche(prev =>
      prev.map(n => n.IDNotifica === IDNotifica ? { ...n, letta: true } : n),
    );
  };

  const segnaLetteTutte = async () => {
    await apiClient.patch('/avvisi/notifiche/leggi-tutte', {});
    setNotifiche(prev => prev.map(n => ({ ...n, letta: true })));
  };

  const nonLette = notifiche.filter(n => !n.letta).length;

  return (
    <div className="flex flex-col h-full pt-[52px] pb-16">

      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-5 pt-5 pb-0 shrink-0">
        <h2 className="text-lg font-bold text-slate-900">{t.avvisi.titolo}</h2>
        <p className="text-sm text-slate-500 mt-0.5 mb-4">{t.avvisi.sottotitolo}</p>

        {/* Tab switcher */}
        <div className="flex gap-0 border-b border-slate-100">
          {(['mappa', 'notifiche'] as const).map(tab_ => (
            <button
              key={tab_}
              onClick={() => setTab(tab_)}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors relative ${
                tab === tab_
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              {tab_ === 'mappa' ? t.avvisi.tabMappa : (
                <span className="flex items-center gap-2">
                  {t.avvisi.tabNotifiche}
                  {nonLette > 0 && (
                    <span className="bg-brand-600 text-white text-[10px] font-bold
                                     w-4 h-4 rounded-full flex items-center justify-center">
                      {nonLette > 9 ? '9+' : nonLette}
                    </span>
                  )}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab Mappa ─────────────────────────────────────────── */}
      {tab === 'mappa' && (
        <div className="flex flex-1 overflow-hidden">
          <div className="flex-1 relative">
            <MapContainer center={CENTER} zoom={13} style={{ height: '100%', width: '100%' }} zoomControl>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              {zone.map(z => {
                const positions = parseWkt(z.coordinateWkt);
                if (!positions.length) return null;
                const iscritto = iscrizioni.has(z.IDZona);
                return (
                  <Polygon
                    key={z.IDZona}
                    positions={positions}
                    pathOptions={{
                      color:       iscritto ? '#0D9488' : '#64748B',
                      fillColor:   iscritto ? '#0D9488' : '#64748B',
                      fillOpacity: iscritto ? 0.25 : 0.1,
                      weight:      iscritto ? 3 : 1.5,
                    }}
                  >
                    <Popup>
                      <p className="font-semibold text-sm mb-2">{z.nome}</p>
                      <button
                        onClick={() => toggleIscrizione(z.IDZona)}
                        disabled={toggling === z.IDZona}
                        className={`w-full py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          iscritto
                            ? 'bg-red-50 text-red-600 hover:bg-red-100'
                            : 'bg-brand-600 text-white hover:bg-brand-700'
                        }`}
                      >
                        {toggling === z.IDZona
                          ? '…'
                          : iscritto
                            ? t.avvisi.disiscriviti
                            : t.avvisi.iscriviti}
                      </button>
                    </Popup>
                  </Polygon>
                );
              })}
            </MapContainer>

            {/* Legenda */}
            <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm
                            rounded-2xl shadow-lg border border-slate-200/80 px-4 py-3 pointer-events-none">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-3 rounded-sm bg-[#0D9488] opacity-80" />
                  <span className="text-xs text-slate-600">{t.avvisi.iscritto}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-3 rounded-sm bg-[#64748B] opacity-40" />
                  <span className="text-xs text-slate-600">{t.avvisi.nonIscritto}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Lista iscrizioni */}
          <div className="w-64 shrink-0 bg-white border-l border-slate-200 overflow-y-auto">
            <div className="p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                {t.avvisi.leIscrizioni} ({iscrizioni.size})
              </p>
              {iscrizioni.size === 0 && (
                <p className="text-sm text-slate-400 text-center py-4">{t.avvisi.nessunIscrizione}</p>
              )}
              {zone.filter(z => iscrizioni.has(z.IDZona)).map(z => (
                <div
                  key={z.IDZona}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl
                             bg-brand-50 border border-brand-100 mb-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-2 h-2 rounded-full bg-brand-500 shrink-0" />
                    <p className="text-sm font-medium text-slate-800 truncate">{z.nome}</p>
                  </div>
                  <button
                    onClick={() => toggleIscrizione(z.IDZona)}
                    disabled={toggling === z.IDZona}
                    className="text-red-400 hover:text-red-600 transition-colors ml-2 shrink-0"
                    title={t.avvisi.disiscriviti}
                  >
                    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd"
                        d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                        clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Tab Notifiche ──────────────────────────────────────── */}
      {tab === 'notifiche' && (
        <div className="flex-1 overflow-y-auto p-5">
          {nonLette > 0 && (
            <button
              onClick={segnaLetteTutte}
              className="mb-4 text-xs font-semibold text-brand-600 hover:text-brand-800 transition-colors"
            >
              {t.avvisi.segnaLetteTutte}
            </button>
          )}

          {notifiche.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <svg className="w-10 h-10 mx-auto mb-3 opacity-30" viewBox="0 0 24 24" fill="currentColor">
                <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <p className="text-sm">{t.avvisi.nessunNotifica}</p>
            </div>
          )}

          <div className="space-y-3">
            {notifiche.map(n => (
              <div
                key={n.IDNotifica}
                onClick={() => !n.letta && segnaLetta(n.IDNotifica)}
                className={`px-4 py-3.5 rounded-2xl border cursor-pointer transition-all ${
                  n.letta
                    ? 'bg-white border-slate-100 opacity-70'
                    : 'bg-brand-50 border-brand-100 hover:border-brand-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.letta ? 'bg-slate-300' : 'bg-brand-500'}`} />
                  <div>
                    <p className="text-sm text-slate-800 leading-snug">{n.messaggio}</p>
                    <p className="text-xs text-slate-400 mt-1">{formatData(n.creata)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
