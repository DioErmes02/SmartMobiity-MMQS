/**
 * Interfaccia di interoperabilità verso i SISTEMI SW AP
 * (componente esterna BLACK-BOX – contestoSmartMobility.md §1.4.1.4).
 *
 * Espone gli endpoint REST/CSV (IQ-4) consumati dai sistemi software
 * dell'Amministrazione Pubblica: export CO2, corse, punti d'interesse, tratte.
 *
 * GET /api/report/co2         → UC-19 VisualizzaCO2Risparmiata (JSON)
 * GET /api/report/co2/export  → UC-19 export CSV (IQ-4)
 * GET /api/report/corse       → UC-20 VisualizzaNumeroCorse (JSON)
 * GET /api/report/corse/export→ UC-20 export CSV (IQ-4)
 * GET /api/report/punti-interesse        → UC-21 (JSON)
 * GET /api/report/punti-interesse/export → UC-21 export CSV (IQ-4)
 * GET /api/report/tratte                 → UC-22 (JSON)
 * GET /api/report/tratte/export          → UC-22 export CSV (IQ-4)
 * IQ-4: header Content-Disposition per sistemi software AP
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  calcolaCO2Risparmiata,
  getNumeroCorse,
  getPuntiInteresse,
  getTransitiTratte,
} from '../controllo/GestioneAP';

// ── IQ-4: helper CSV ─────────────────────────────────────────

function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escape  = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [
    headers.join(','),
    ...rows.map(r => headers.map(h => escape(r[h])).join(',')),
  ].join('\r\n');
}

function sendCsv(res: Response, filename: string, csv: string): void {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send('﻿' + csv); // BOM per Excel
}

export const sistemiSwApRouter = Router();
sistemiSwApRouter.use(authMiddleware);

// Middleware: solo AP
function soloAP(req: Request, res: Response, next: () => void): void {
  if (req.attore?.ruolo !== 'ap') {
    res.status(403).json({ messaggio: 'Accesso riservato all\'Amministrazione Pubblica.' });
    return;
  }
  next();
}

// GET /api/report/co2/export  IQ-4: CSV per sistemi software AP
sistemiSwApRouter.get('/co2/export', soloAP, async (_req: Request, res: Response): Promise<void> => {
  try {
    const report = await calcolaCO2Risparmiata();
    const rows = report.perTipologia.map(r => ({
      tipologia:    r.tipologia,
      numCorse:     r.numCorse,
      distanzaKm:   r.distanzaKm.toFixed(2),
      co2KgSalvata: r.co2KgSalvata.toFixed(3),
    }));
    const date = new Date().toISOString().slice(0, 10);
    sendCsv(res as unknown as Response, `report-co2-${date}.csv`, toCsv(rows));
  } catch (err) {
    console.error('[report/co2/export]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// GET /api/report/co2
sistemiSwApRouter.get('/co2', soloAP, async (_req: Request, res: Response): Promise<void> => {
  try {
    const report = await calcolaCO2Risparmiata();
    res.json(report);
  } catch (err) {
    console.error('[report/co2]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// GET /api/report/punti-interesse/export  IQ-4: CSV per sistemi software AP (UC-21)
sistemiSwApRouter.get('/punti-interesse/export', soloAP, async (_req: Request, res: Response): Promise<void> => {
  try {
    const punti = await getPuntiInteresse();
    const rows = punti.map(p => ({
      IDPunto: p.IDPunto,
      nome:    p.nome,
      tipo:    p.tipo,
      lat:     p.lat.toFixed(6),
      lon:     p.lon.toFixed(6),
    }));
    const date = new Date().toISOString().slice(0, 10);
    sendCsv(res as unknown as Response, `report-punti-interesse-${date}.csv`, toCsv(rows));
  } catch (err) {
    console.error('[report/punti-interesse/export]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// GET /api/report/punti-interesse  → UC-21
sistemiSwApRouter.get('/punti-interesse', soloAP, async (_req: Request, res: Response): Promise<void> => {
  try {
    const punti = await getPuntiInteresse();
    res.json({ punti });
  } catch (err) {
    console.error('[report/punti-interesse]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// GET /api/report/tratte/export?dataInizio&dataFine&soglia  IQ-4: CSV per sistemi software AP (UC-22)
sistemiSwApRouter.get('/tratte/export', soloAP, async (req: Request, res: Response): Promise<void> => {
  const { dataInizio, dataFine, soglia } = req.query as Record<string, string | undefined>;
  const fine   = dataFine   ?? new Date().toISOString().slice(0, 10);
  const inizio = dataInizio ?? (() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10);
  })();
  const sogliaNum = Math.max(0, parseInt(soglia ?? '0', 10) || 0);
  try {
    const tratte = await getTransitiTratte(inizio, fine, sogliaNum);
    const rows = tratte.map(t => ({
      IDTratta:    t.IDTratta,
      nome:        t.nome,
      startLat:    t.startLat.toFixed(6),
      startLon:    t.startLon.toFixed(6),
      endLat:      t.endLat.toFixed(6),
      endLon:      t.endLon.toFixed(6),
      numTransiti: t.numTransiti,
    }));
    const date = new Date().toISOString().slice(0, 10);
    sendCsv(res as unknown as Response, `report-tratte-${date}.csv`, toCsv(rows));
  } catch (err) {
    console.error('[report/tratte/export]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// GET /api/report/tratte?dataInizio=YYYY-MM-DD&dataFine=YYYY-MM-DD&soglia=N  → UC-22
sistemiSwApRouter.get('/tratte', soloAP, async (req: Request, res: Response): Promise<void> => {
  const { dataInizio, dataFine, soglia } = req.query as Record<string, string | undefined>;

  const fine   = dataFine   ?? new Date().toISOString().slice(0, 10);
  const inizio = dataInizio ?? (() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  })();
  const sogliaNum = Math.max(0, parseInt(soglia ?? '0', 10) || 0);

  try {
    const tratte = await getTransitiTratte(inizio, fine, sogliaNum);
    res.json({ tratte, dataInizio: inizio, dataFine: fine, soglia: sogliaNum });
  } catch (err) {
    console.error('[report/tratte]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// GET /api/report/corse/export  IQ-4: CSV per sistemi software AP
sistemiSwApRouter.get('/corse/export', soloAP, async (req: Request, res: Response): Promise<void> => {
  const { dataInizio, dataFine, tipologia } = req.query as Record<string, string | undefined>;
  const fine   = dataFine   ?? new Date().toISOString().slice(0, 10);
  const inizio = dataInizio ?? (() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10);
  })();
  try {
    const report = await getNumeroCorse(inizio, fine, tipologia);
    const rows = report.perGiorno.map(r => ({
      giorno:  r.giorno,
      auto:    r.auto,
      bici:    r.bici,
      scooter: r.scooter,
      totale:  r.totale,
    }));
    const date = new Date().toISOString().slice(0, 10);
    sendCsv(res as unknown as Response, `report-corse-${date}.csv`, toCsv(rows));
  } catch (err) {
    console.error('[report/corse/export]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// GET /api/report/corse?dataInizio=YYYY-MM-DD&dataFine=YYYY-MM-DD&tipologia=auto
sistemiSwApRouter.get('/corse', soloAP, async (req: Request, res: Response): Promise<void> => {
  const { dataInizio, dataFine, tipologia } = req.query as Record<string, string | undefined>;

  // Defaults: arco temporale predefinito = ultimi 30 giorni
  const fine   = dataFine   ?? new Date().toISOString().slice(0, 10);
  const inizio = dataInizio ?? (() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  })();

  try {
    const report = await getNumeroCorse(inizio, fine, tipologia);
    res.json(report);
  } catch (err) {
    console.error('[report/corse]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});
