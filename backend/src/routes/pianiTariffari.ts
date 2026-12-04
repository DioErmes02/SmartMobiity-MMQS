/**
 * Routes – GestionePianiTariffari
 * GET  /api/piani          → UC-10 lista piani disponibili
 * GET  /api/piani/utente   → stato piano corrente dell'utente
 * POST /api/piani/:id/acquista → acquisto piano
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  getPianiDisponibili,
  getPianoUtente,
  acquistaPiano,
} from '../controllo/GestionePianiTariffari';

export const pianiRouter = Router();
pianiRouter.use(authMiddleware);

// GET /api/piani
pianiRouter.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const piani = await getPianiDisponibili();
    res.json({ piani });
  } catch (err) {
    console.error('[piani/]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// GET /api/piani/utente
pianiRouter.get('/utente', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') {
    res.status(403).json({ messaggio: 'Accesso riservato agli utenti.' });
    return;
  }
  try {
    const info = await getPianoUtente(userId);
    res.json(info);
  } catch (err) {
    console.error('[piani/utente]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// POST /api/piani/:id/acquista
pianiRouter.post('/:id/acquista', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') {
    res.status(403).json({ messaggio: 'Accesso riservato agli utenti.' });
    return;
  }
  try {
    const result = await acquistaPiano(userId, req.params.id);
    res.json(result);  // include IDTransazione, metodoPagamento per step 4 UC-11
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'METODO_PAGAMENTO_MANCANTE') {
        res.status(422).json({ codice: 'METODO_PAGAMENTO_MANCANTE' });
        return;
      }
      if (err.message === 'PIANO_GIA_ATTIVO') {
        res.status(409).json({ codice: 'PIANO_GIA_ATTIVO' });
        return;
      }
      if (err.message === 'Piano tariffario non trovato.') {
        res.status(404).json({ messaggio: err.message });
        return;
      }
    }
    console.error('[piani/acquista]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});
