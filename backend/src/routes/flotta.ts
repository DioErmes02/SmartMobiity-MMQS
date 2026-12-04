/**
 * Routes – Flotta
 * UC-13 ControllaStatoMezzi
 * UC-14 MonitoraTempiServizioClienti
 * UC-16 AttivaBloccoForzato
 */

import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { getFlottaCompleta, getMezziInAnomalia, attivaBloccoForzato } from '../controllo/GestioneFlotta';
import { getTempiMediRisoluzione } from '../controllo/GestioneServizioClienti';

const router = Router();

function soloOperatore(req: Request, res: Response, next: NextFunction) {
  if (req.attore?.ruolo !== 'operatore') {
    res.status(403).json({ errore: 'Accesso riservato all\'operatore.' });
    return;
  }
  next();
}

// UC-13 – flotta completa
router.get('/', authMiddleware, soloOperatore, async (_req: Request, res: Response) => {
  const mezzi = await getFlottaCompleta();
  res.json({ mezzi });
});

// UC-14 – tempi medi risoluzione segnalazioni
router.get('/tempi-servizio', authMiddleware, soloOperatore, async (_req: Request, res: Response) => {
  const dati = await getTempiMediRisoluzione();
  res.json(dati);
});

// UC-16 – mezzi in anomalia
router.get('/anomalie', authMiddleware, soloOperatore, async (_req: Request, res: Response) => {
  const mezzi = await getMezziInAnomalia();
  res.json({ mezzi });
});

// UC-16 – attiva blocco forzato
router.patch('/:id/blocco', authMiddleware, soloOperatore, async (req: Request, res: Response) => {
  const ok = await attivaBloccoForzato(req.params.id);
  if (!ok) {
    res.status(409).json({ errore: 'MEZZO_NON_IN_ANOMALIA' });
    return;
  }
  res.json({ messaggio: 'Blocco forzato attivato.' });
});

export default router;
