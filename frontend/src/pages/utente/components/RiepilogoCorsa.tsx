/**
 * UC-8 EffettuaCorsa – step 17
 * Riepilogo del costo della corsa al termine.
 * AI-2: notifica di conferma termine.
 * IQ-2: multilingua.
 */

import React from 'react';
import { useI18n } from '../../../i18n';

interface RiepilogoData {
  durataTotaleMin:     number;
  durataAttivaMin:     number;
  durataSostaMin:      number;
  costoBrutto:         number;
  minutiPianoUsati:    number;
  creditoBonusUsato:   number;
  costoNetto:          number;
  bonusZonaGuadagnato: number;
  pagamentoEffettuato: boolean;
  IDTransazione:       string | null;
  metodoPagamento:     string | null;
  messaggio:           string;
}

interface Props {
  riepilogo: RiepilogoData;
  onChiudi:  () => void;
}

function RigaVoce({
  label, valore, sottolineato, verde, rosso, bold,
}: {
  label: string; valore: string;
  sottolineato?: boolean; verde?: boolean; rosso?: boolean; bold?: boolean;
}) {
  return (
    <div className={`flex justify-between items-center py-2 ${
      sottolineato ? 'border-b border-slate-100' : ''
    }`}>
      <span className={`text-sm ${bold ? 'font-semibold text-slate-800' : 'text-slate-500'}`}>
        {label}
      </span>
      <span className={`text-sm font-semibold ${
        verde ? 'text-emerald-600' : rosso ? 'text-red-600' : 'text-slate-800'
      }`}>
        {valore}
      </span>
    </div>
  );
}

function formatMin(min: number): string {
  const m = Math.floor(min);
  const s = Math.round((min - m) * 60);
  if (m === 0) return `${s}s`;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

export function RiepilogoCorsa({ riepilogo, onChiudi }: Props) {
  const { t } = useI18n();
  const {
    durataTotaleMin, durataAttivaMin, durataSostaMin,
    costoBrutto, minutiPianoUsati, creditoBonusUsato,
    costoNetto, bonusZonaGuadagnato, pagamentoEffettuato,
    IDTransazione, metodoPagamento,
    messaggio,
  } = riepilogo;

  const hasSosta  = durataSostaMin > 0;
  const hasPiano  = minutiPianoUsati > 0;
  const hasBonus  = creditoBonusUsato > 0;
  const hasZona   = bonusZonaGuadagnato > 0;

  return (
    <div className="absolute inset-0 z-[1200] flex flex-col items-center justify-end
                    bg-slate-900/60 backdrop-blur-[3px]">
      <div className="w-full bg-white rounded-t-3xl shadow-2xl px-6 pt-6 pb-10 max-h-[85vh]
                      overflow-y-auto animate-[slideUp_0.3s_ease-out]">

        {/* AI-2: intestazione di conferma */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mb-3">
            <svg className="w-8 h-8 text-emerald-600" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-slate-900">{t.corsa.riepilogo.titolo}</h2>
          <p className="text-sm text-slate-500 mt-1">{messaggio}</p>
        </div>

        {/* Dettaglio durata */}
        <div className="bg-slate-50 rounded-2xl px-4 py-3 mb-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
            {t.corsa.riepilogo.durata}
          </p>
          <RigaVoce label={t.corsa.riepilogo.durataTotale}
            valore={formatMin(durataTotaleMin)} sottolineato={hasSosta} />
          {hasSosta && (
            <>
              <RigaVoce label={t.corsa.riepilogo.durataAttiva}  valore={formatMin(durataAttivaMin)} />
              <RigaVoce label={t.corsa.riepilogo.durataSosta}   valore={formatMin(durataSostaMin)} />
            </>
          )}
        </div>

        {/* Dettaglio costo */}
        <div className="bg-slate-50 rounded-2xl px-4 py-3 mb-5">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
            {t.corsa.riepilogo.costo}
          </p>
          <RigaVoce label={t.corsa.riepilogo.costoBrutto}
            valore={`€ ${costoBrutto.toFixed(2)}`} sottolineato={hasPiano || hasBonus} />
          {/* Prima il credito bonus, poi i minuti del piano (UC-8 step 13) */}
          {hasBonus && (
            <RigaVoce
              label={t.corsa.riepilogo.bonusUsato}
              valore={`- € ${creditoBonusUsato.toFixed(2)}`}
              verde
            />
          )}
          {hasPiano && (
            <RigaVoce
              label={t.corsa.riepilogo.pianoCopertura(minutiPianoUsati)}
              valore={`- € ${Math.max(0, costoBrutto - creditoBonusUsato - costoNetto).toFixed(2)}`}
              verde
            />
          )}
        </div>

        {/* Costo finale */}
        <div className={`rounded-2xl px-5 py-4 mb-5 flex items-center justify-between ${
          costoNetto === 0 ? 'bg-emerald-50 border border-emerald-200' : 'bg-slate-900'
        }`}>
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wide ${
              costoNetto === 0 ? 'text-emerald-600' : 'text-slate-400'
            }`}>
              {t.corsa.riepilogo.totaleDovuto}
            </p>
            {pagamentoEffettuato && costoNetto > 0 && metodoPagamento && (
              <p className="text-[10px] text-slate-400 mt-0.5">
                {metodoPagamento}
              </p>
            )}
          </div>
          <p className={`text-3xl font-black ${
            costoNetto === 0 ? 'text-emerald-600' : 'text-white'
          }`}>
            {costoNetto === 0 ? '🎉 €0.00' : `€ ${costoNetto.toFixed(2)}`}
          </p>
        </div>

        {/* Zona designata – credito bonus MATURATO (mostrato per ultimo, dopo le
            sottrazioni di bonus accumulato e minuti del piano) */}
        {hasZona && (
          <div className="mb-5 bg-emerald-50 border border-emerald-200 rounded-2xl
                          px-4 py-3 flex items-center gap-3">
            <span className="text-2xl">🎉</span>
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                {t.corsa.riepilogo.bonusZona}
              </p>
              <p className="text-xs text-emerald-600">
                +€{bonusZonaGuadagnato.toFixed(2)} {t.corsa.riepilogo.bonusZonaSottotitolo}
              </p>
            </div>
          </div>
        )}

        {/* UC-11 step 4 – esito transazione */}
        {pagamentoEffettuato && IDTransazione && (
          <div className="mb-5 bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3">
            <p className="text-xs font-semibold text-emerald-700 mb-1">
              ✓ {t.pagamento.esitoTitolo}
            </p>
            {metodoPagamento && (
              <p className="text-xs text-emerald-600">
                {t.pagamento.metodoDiPagamento}: {metodoPagamento}
              </p>
            )}
            <p className="text-[10px] text-emerald-500 font-mono mt-1 truncate">
              {t.pagamento.transazione}: {IDTransazione}
            </p>
          </div>
        )}

        <button
          onClick={onChiudi}
          className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white
                     font-semibold text-sm transition-colors"
        >
          {t.corsa.riepilogo.chiudi}
        </button>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>
    </div>
  );
}
