/**
 * UC-23 DefinisciZone – area AP (zone critiche)
 */

import React, { useState, useEffect } from 'react';
import { ZoneMapEditor, ZonaDisplay } from '../../components/ZoneMapEditor';
import { apiClient } from '../../api/client';
import { useI18n } from '../../i18n';

export function APZonePage() {
  const { t } = useI18n();
  const [zone,     setZone]     = useState<ZonaDisplay[]>([]);
  const [errore,   setErrore]   = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [successo, setSuccesso] = useState<string | null>(null);

  useEffect(() => {
    apiClient.get<{ zone: ZonaDisplay[] }>('/zone')
      .then(r => setZone(r.data.zone))
      .catch(() => {});
  }, []);

  const handleSalva = async (nome: string, coordinate: [number, number][]) => {
    setErrore(null);
    setSuccesso(null);
    setSalvando(true);
    try {
      const res = await apiClient.post<{ IDZona: string; messaggio: string }>(
        '/zone',
        { nome, coordinate },
      );
      setSuccesso(res.data.messaggio);
      const r2 = await apiClient.get<{ zone: ZonaDisplay[] }>('/zone');
      setZone(r2.data.zone);
    } catch (e: unknown) {
      const err = (e as { response?: { data?: { errore?: string } } })?.response?.data?.errore;
      setErrore(err ?? 'ERRORE_GENERICO');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="flex flex-col h-full">

      <div className="bg-white border-b border-slate-200 px-6 py-4 shrink-0">
        <h2 className="text-xl font-bold text-slate-900">{t.zone.titoloCritiche}</h2>
        <p className="text-sm text-slate-500 mt-0.5">{t.zone.sottotitoloCritiche}</p>
        {successo && (
          <div className="mt-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
            {successo}
          </div>
        )}
      </div>

      <ZoneMapEditor
        zone={zone}
        tipoNuova="critica"
        onSalva={handleSalva}
        labelDisegna={t.zone.disegna}
        labelSalva={t.zone.salva}
        labelAnnulla={t.zone.annulla}
        labelNome={t.zone.nomeZona}
        labelNomePh={t.zone.nomeZonaPh}
        labelVertici={t.zone.istruzioniVertici}
        labelSovrapposta={t.zone.errSovrapposta}
        labelConteggio={t.zone.pluraleCritiche}
        errore={errore}
        salvando={salvando}
      />
    </div>
  );
}
