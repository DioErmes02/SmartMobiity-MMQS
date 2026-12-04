import React from 'react';
import { useI18n } from '../../../i18n';
import type { TipologiaMezzo } from '../../../types/mezzo';

interface Props {
  raggio:          number;
  tipologia:       TipologiaMezzo | null;
  totale:          number;
  ultimoAggiornamento: Date | null;
  onRaggioChange:  (r: number) => void;
  onTipologiaChange: (t: TipologiaMezzo | null) => void;
}

const TIPOLOGIE: { key: TipologiaMezzo | null; emoji: string; labelKey: 'tutti' | 'auto' | 'bici' | 'scooter' }[] = [
  { key: null,      emoji: '🗺️',  labelKey: 'tutti'   },
  { key: 'auto',    emoji: '🚗',  labelKey: 'auto'    },
  { key: 'bici',    emoji: '🚲',  labelKey: 'bici'    },
  { key: 'scooter', emoji: '🛵',  labelKey: 'scooter' },
];

export function FilterBar({ raggio, tipologia, totale, ultimoAggiornamento, onRaggioChange, onTipologiaChange }: Props) {
  const { t } = useI18n();

  const oraStr = ultimoAggiornamento
    ? ultimoAggiornamento.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : '—';

  return (
    <div className="absolute top-4 left-4 z-[1000] flex flex-col gap-2 pointer-events-none">

      {/* Panel filtri */}
      <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg border border-slate-200/80 p-4 w-72 pointer-events-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-slate-800">{t.mezzi.titolo}</span>
          <span className="text-xs font-medium text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full">
            {t.mezzi.mezziTrovati(totale)}
          </span>
        </div>

        {/* Filtro tipologia */}
        <div className="mb-4">
          <p className="text-xs font-medium text-slate-500 mb-2">{t.mezzi.filtraTipologia}</p>
          <div className="flex gap-1.5">
            {TIPOLOGIE.map(({ key, emoji, labelKey }) => (
              <button
                key={String(key)}
                onClick={() => onTipologiaChange(key)}
                className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 px-1 rounded-xl text-xs font-medium transition-all duration-150 ${
                  tipologia === key
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span className="text-base leading-none">{emoji}</span>
                <span className="leading-none">{t.mezzi[labelKey]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Slider raggio */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs font-medium text-slate-500">{t.mezzi.raggio}</p>
            <span className="text-xs font-semibold text-brand-700">{t.mezzi.raggioKm(raggio)}</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={5}
            step={0.5}
            value={raggio}
            onChange={e => onRaggioChange(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-200 rounded-full appearance-none cursor-pointer
                       [&::-webkit-slider-thumb]:appearance-none
                       [&::-webkit-slider-thumb]:w-4
                       [&::-webkit-slider-thumb]:h-4
                       [&::-webkit-slider-thumb]:rounded-full
                       [&::-webkit-slider-thumb]:bg-brand-600
                       [&::-webkit-slider-thumb]:border-2
                       [&::-webkit-slider-thumb]:border-white
                       [&::-webkit-slider-thumb]:shadow-sm"
          />
          <div className="flex justify-between text-[10px] text-slate-400 mt-1">
            <span>0.5 km</span>
            <span>5 km</span>
          </div>
        </div>
      </div>

      {/* Badge aggiornamento (IIN-3) */}
      <div className="self-start bg-white/90 backdrop-blur-sm rounded-xl shadow-sm border border-slate-200/60
                      px-3 py-1.5 flex items-center gap-1.5 pointer-events-auto">
        <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
        <span className="text-xs text-slate-500">
          {t.mezzi.aggiornato} {oraStr}
        </span>
      </div>

    </div>
  );
}
