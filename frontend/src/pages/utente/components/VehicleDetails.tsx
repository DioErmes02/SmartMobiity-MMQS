import React from 'react';
import { useI18n } from '../../../i18n';
import type { MezzoUI } from '../../../types/mezzo';

interface Props {
  mezzo:              MezzoUI;
  onClose:            () => void;
  onPrenota?:         () => void;
  onAvviaCorsa?:      () => void;   // UC-8: avvio diretto da mezzo disponibile selezionato
  prenotando?:        boolean;
  onTrovaPercorso?:   () => void;
  trovapercorsoLabel?: string;
  mostraDettagli?:    boolean;   // default true: mostra batteria/targa/autonomia/distanza
}

const TIPO_LABEL: Record<string, string> = {
  auto:    '🚗 Auto',
  bici:    '🚲 Bicicletta',
  scooter: '🛵 Scooter',
};

const TIPO_COLOR: Record<string, string> = {
  auto:    'bg-blue-100 text-blue-700',
  bici:    'bg-emerald-100 text-emerald-700',
  scooter: 'bg-amber-100 text-amber-700',
};

function BatteryBar({ level }: { level: number }) {
  const color =
    level > 60 ? 'bg-emerald-500' :
    level > 30 ? 'bg-amber-500' :
                 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${level}%` }} />
      </div>
      <span className="text-sm font-semibold text-slate-700 w-10 text-right">{level}%</span>
    </div>
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-medium text-slate-800">{children}</span>
    </div>
  );
}

export function VehicleDetails({ mezzo, onClose, onPrenota, onAvviaCorsa, prenotando, onTrovaPercorso, trovapercorsoLabel, mostraDettagli = true }: Props) {
  const { t } = useI18n();

  const distanzaLabel = mezzo.distanzaKm !== undefined
    ? (mezzo.distanzaKm < 1
        ? t.mezzi.distanza(mezzo.distanzaKm)
        : t.mezzi.distanzaKm(mezzo.distanzaKm))
    : '—';

  return (
    /* Pannello slide-up dal basso */
    <div
      className="absolute bottom-0 left-0 right-0 z-[1000] pointer-events-auto
                 bg-white rounded-t-3xl shadow-2xl border-t border-slate-200/80
                 animate-[slideUp_0.25s_ease-out]"
      style={{ maxHeight: '60vh', overflowY: 'auto' }}
    >
      <div className="px-5 pt-5 pb-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{mezzo.modello}</h3>
            <span className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full mt-1 ${TIPO_COLOR[mezzo.tipologia]}`}>
              {TIPO_LABEL[mezzo.tipologia]}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center
                       text-slate-500 hover:text-slate-700 transition-colors ml-3 shrink-0 mt-0.5"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {mostraDettagli && (
          <>
            {/* Batteria (evidenziata) */}
            <div className="bg-slate-50 rounded-xl p-3.5 mb-4">
              <p className="text-xs font-medium text-slate-500 mb-2">{t.caratteristiche.batteria}</p>
              <BatteryBar level={mezzo.livelloBatteria} />
            </div>

            {/* Dettagli – UC-3 */}
            <div className="divide-y divide-slate-100">
              <DetailRow label={t.caratteristiche.targa}>{mezzo.targa}</DetailRow>
              <DetailRow label={t.caratteristiche.autonomia}>
                {mezzo.autonomia} {t.caratteristiche.km}
              </DetailRow>
              <DetailRow label={t.caratteristiche.stato}>
                <span className="inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {t.caratteristiche.disponibile}
                </span>
              </DetailRow>
              <DetailRow label={t.caratteristiche.distanza}>{distanzaLabel}</DetailRow>
            </div>
          </>
        )}

        {/* CTA – Trova percorso (UC-5) o Prenota diretto (IQ-1) */}
        <div className="mt-5 flex flex-col gap-2">
          {onTrovaPercorso && (
            <button
              onClick={onTrovaPercorso}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800
                         text-white font-semibold text-sm transition-colors shadow-sm shadow-brand-600/20
                         flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd"
                  d="M12 1.586l-4 4v12.828l4-4V1.586zM3.707 3.293A1 1 0 002 4v10a1 1 0 00.293.707L6 18.414V5.586L3.707 3.293zM17.707 5.293L14 1.586v12.828l2.293 2.293A1 1 0 0018 16V6a1 1 0 00-.293-.707z"
                  clipRule="evenodd"
                />
              </svg>
              {trovapercorsoLabel ?? t.percorso.trovapercorso}
            </button>
          )}
          {onPrenota && !onTrovaPercorso && (
            <button
              onClick={onPrenota}
              disabled={prenotando}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800
                         text-white font-semibold text-sm transition-colors shadow-sm shadow-brand-600/20
                         disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {prenotando && (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {t.caratteristiche.prenota}
            </button>
          )}
          {/* UC-8: avvio diretto della corsa da mezzo disponibile (ramo "mezzo selezionato") */}
          {onAvviaCorsa && !onTrovaPercorso && (
            <button
              onClick={onAvviaCorsa}
              disabled={prenotando}
              className="w-full py-3 rounded-xl border border-brand-600 text-brand-700
                         hover:bg-brand-50 font-semibold text-sm transition-colors
                         disabled:opacity-50"
            >
              {t.caratteristiche.avviaCorsa}
            </button>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to   { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
