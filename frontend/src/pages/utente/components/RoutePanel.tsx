/**
 * UC-5 TrovaPercorso + UC-6 CalcolaStimaCosto
 *
 * Pannello slide-up che mostra:
 * - Input destinazione (AddressSearch)
 * - Due opzioni di percorso: Standard | Ottimizzato
 * - Dettaglio stima costo (UC-6) per il percorso selezionato
 * - Pulsante Prenota (collega a UC-4, IQ-1)
 */

import React, { useState, useRef } from 'react';
import { useI18n } from '../../../i18n';
import { AddressSearch } from './AddressSearch';
import type { RisultatoPercorsi, PercorsoUI, Destinazione } from '../../../types/percorso';
import type { MezzoUI } from '../../../types/mezzo';

// ── Helper formatters ─────────────────────────────────────────

function formatDurata(sec: number): string {
  const m = Math.round(sec / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}min`;
}

function formatDistanza(mt: number): string {
  return mt >= 1000 ? `${(mt / 1000).toFixed(1)} km` : `${Math.round(mt)} m`;
}

function formatEuro(n: number): string {
  return `€ ${n.toFixed(2)}`;
}

// ── Route Option Card ─────────────────────────────────────────

interface RouteCardProps {
  percorso:  PercorsoUI;
  selezionato: boolean;
  onClick:   () => void;
}

function RouteCard({ percorso, selezionato, onClick }: RouteCardProps) {
  const { t } = useI18n();
  const isOtt = percorso.tipo === 'ottimizzato';

  return (
    <button
      onClick={onClick}
      className={`flex-1 rounded-xl border-2 p-3 text-left transition-all duration-150 ${
        selezionato
          ? isOtt
            ? 'border-brand-500 bg-brand-50'
            : 'border-blue-500 bg-blue-50'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="flex items-center gap-1.5 mb-2">
        <span className={`w-2 h-2 rounded-full ${isOtt ? 'bg-brand-500' : 'bg-blue-500'}`} />
        <span className="text-xs font-semibold text-slate-700">
          {isOtt ? t.percorso.ottimizzato : t.percorso.standard}
        </span>
        {isOtt && percorso.zoneEvitate > 0 && (
          <span className="ml-auto text-[10px] bg-brand-100 text-brand-700 px-1.5 py-0.5 rounded-full font-medium">
            {t.percorso.zoneEvitate(percorso.zoneEvitate)}
          </span>
        )}
      </div>

      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-base font-bold text-slate-900">{formatDurata(percorso.durata)}</span>
        <span className="text-xs text-slate-500">{formatDistanza(percorso.distanza)}</span>
      </div>

      <span className={`text-sm font-semibold ${isOtt ? 'text-brand-700' : 'text-blue-700'}`}>
        {formatEuro(percorso.stimaCosto.costoFinale)}
      </span>
    </button>
  );
}

// ── Dettaglio stima costo (UC-6) ──────────────────────────────

function CostDetail({ stima }: { stima: PercorsoUI['stimaCosto'] }) {
  const { t } = useI18n();

  const rows: { label: string; valore: string; evidenzia?: boolean; sottolinea?: boolean }[] = [
    { label: `${stima.minutiStimati} min × ${formatEuro(stima.tariffaPerMinuto)}/min`, valore: formatEuro(stima.costoBase) },
    ...(stima.scontoBonus > 0  ? [{ label: t.percorso.creditiBonus, valore: `−${formatEuro(stima.scontoBonus)}`, evidenzia: true }] : []),
    ...(stima.scontoMinuti > 0 ? [{ label: `${t.percorso.pianoMinuti} (${stima.minutiUsatiDaPiano} min)`, valore: `−${formatEuro(stima.scontoMinuti)}`, evidenzia: true }] : []),
    { label: t.percorso.totaleStimato, valore: formatEuro(stima.costoFinale), sottolinea: true },
  ];

  return (
    <div className="bg-slate-50 rounded-xl px-4 py-3 space-y-1.5">
      {rows.map((r, i) => (
        <div
          key={i}
          className={`flex items-center justify-between text-sm ${
            r.sottolinea ? 'pt-1.5 border-t border-slate-200 font-semibold text-slate-900' : 'text-slate-600'
          }`}
        >
          <span>{r.label}</span>
          <span className={r.evidenzia ? 'text-brand-700 font-medium' : ''}>{r.valore}</span>
        </div>
      ))}
    </div>
  );
}

// ── Pannello principale ───────────────────────────────────────

interface Props {
  mezzo:         MezzoUI;
  destinazione:  Destinazione | null;
  risultato:     RisultatoPercorsi | null;
  calcolando:    boolean;
  errore:        string | null;
  onDestinazioneSet: (d: Destinazione) => void;
  onDestinazioneClear: () => void;
  onRouteSelezionata: (tipo: 'standard' | 'ottimizzato') => void;
  routeSelezionata: 'standard' | 'ottimizzato';
  onClose:       () => void;
  onPrenota?:    () => void;   // opzionale: se assente, il pulsante Prenota non viene mostrato
  prenotando?:   boolean;
}

export function RoutePanel({
  mezzo, destinazione, risultato, calcolando, errore,
  onDestinazioneSet, onDestinazioneClear,
  onRouteSelezionata, routeSelezionata,
  onClose, onPrenota, prenotando = false,
}: Props) {
  const { t } = useI18n();

  const percorsoAttivo = risultato
    ? (routeSelezionata === 'ottimizzato' ? risultato.ottimizzato : risultato.standard)
    : null;

  const tipoEmoji: Record<string, string> = { auto: '🚗', bici: '🚲', scooter: '🛵' };

  // ── Trascinamento verso il basso per abbassare (collassare) il pannello ──
  // Il pannello non viene chiuso (il mezzo resta selezionato): si riduce alla
  // sola lineetta e si riapre toccando/trascinando la lineetta verso l'alto.
  const [dragY, setDragY]       = useState(0);
  const [dragging, setDragging] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const startY = useRef<number | null>(null);
  const COLLASSO_PX = 100;

  const onHandleDown = (e: React.PointerEvent) => {
    startY.current = e.clientY;
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onHandleMove = (e: React.PointerEvent) => {
    if (startY.current === null || collapsed) return;
    setDragY(Math.max(0, e.clientY - startY.current));
  };
  const onHandleUp = () => {
    if (startY.current === null) return;
    const moved = dragY;
    startY.current = null;
    setDragging(false);
    setDragY(0);
    if (collapsed) { setCollapsed(false); return; }   // tap/drag-up quando collassato → riapri
    if (moved > COLLASSO_PX) setCollapsed(true);       // trascinato in basso → collassa
  };

  return (
    <div
      className="absolute bottom-0 left-0 right-0 z-[1000] pointer-events-auto
                 bg-white rounded-t-3xl shadow-2xl border-t border-slate-200/80
                 flex flex-col"
      style={{
        maxHeight: '72vh',
        transform: `translateY(${dragY}px)`,
        transition: dragging ? 'none' : 'transform 0.25s ease-out',
      }}
    >
      {/* Handle – trascinabile verso il basso per abbassare/chiudere il pannello */}
      <div
        onPointerDown={onHandleDown}
        onPointerMove={onHandleMove}
        onPointerUp={onHandleUp}
        role="button"
        aria-label="Trascina per chiudere"
        className="w-full flex justify-center pt-3 pb-2 shrink-0 cursor-grab active:cursor-grabbing touch-none group"
      >
        <div className="w-10 h-1.5 bg-slate-300 group-hover:bg-slate-400 rounded-full transition-colors" />
      </div>

      <div className={`flex-1 overflow-y-auto px-5 pb-6 space-y-4 ${collapsed ? 'hidden' : ''}`}>

        {/* Header con mezzo e close */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">{tipoEmoji[mezzo.tipologia]}</span>
            <div>
              <p className="text-sm font-semibold text-slate-900">{mezzo.modello}</p>
              <p className="text-xs text-slate-500">{mezzo.targa}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center
                       justify-center text-slate-500 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {/* Destinazione (AddressSearch – UC-5 pre-condition) */}
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1.5">{t.percorso.destinazione}</p>
          <AddressSearch
            value={destinazione?.nome ?? ''}
            onSelect={onDestinazioneSet}
            onClear={onDestinazioneClear}
            placeholder={t.percorso.inserisciDestinazione}
          />
        </div>

        {/* Loading */}
        {calcolando && (
          <div className="flex items-center justify-center py-6 gap-3">
            <svg className="w-5 h-5 text-brand-500 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-sm text-slate-500">{t.percorso.calcolando}</span>
          </div>
        )}

        {/* Errore */}
        {errore && !calcolando && (
          <div className="flex items-start gap-2 text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-3 text-sm">
            <svg className="w-4 h-4 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            {errore}
          </div>
        )}

        {/* Risultati percorsi – UC-5 step 3 */}
        {risultato && !calcolando && (
          <>
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">{t.percorso.scegliPercorso}</p>
              <div className="flex gap-2">
                <RouteCard
                  percorso={risultato.standard}
                  selezionato={routeSelezionata === 'standard'}
                  onClick={() => onRouteSelezionata('standard')}
                />
                <RouteCard
                  percorso={risultato.ottimizzato}
                  selezionato={routeSelezionata === 'ottimizzato'}
                  onClick={() => onRouteSelezionata('ottimizzato')}
                />
              </div>
            </div>

            {/* Dettaglio costo – UC-6 step 3 */}
            {percorsoAttivo && (
              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">{t.percorso.stimaCosto}</p>
                <CostDetail stima={percorsoAttivo.stimaCosto} />
              </div>
            )}

            {/* Prenota – UC-7 (IQ-1: 3° tap) — solo se onPrenota fornito */}
            {onPrenota && (
              <button
                onClick={onPrenota}
                disabled={prenotando}
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800
                           text-white font-semibold text-sm transition-colors shadow-sm shadow-brand-600/20
                           disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {prenotando ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    {t.caratteristiche.prenota}
                  </>
                ) : t.caratteristiche.prenota}
              </button>
            )}
          </>
        )}

        {/* Prompt iniziale */}
        {!risultato && !calcolando && !errore && !destinazione && (
          <p className="text-sm text-slate-400 text-center py-2">{t.percorso.suggerimento}</p>
        )}

      </div>
    </div>
  );
}
