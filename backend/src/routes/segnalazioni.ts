/**
 * Routes – GestioneServizioClienti
 * POST /api/segnalazioni → UC-12 InviaSegnalazione
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { inviaSegnalazione, getSegnalazioniAll } from '../controllo/GestioneServizioClienti';

export const segnalazioniRouter = Router();
segnalazioniRouter.use(authMiddleware);

// GET /api/segnalazioni – UC-18 ControllaSegnalazioni (solo Operatore)
segnalazioniRouter.get('/', async (req: Request, res: Response): Promise<void> => {
  if (req.attore?.ruolo !== 'operatore') {
    res.status(403).json({ messaggio: 'Accesso riservato agli operatori.' });
    return;
  }
  try {
    const segnalazioni = await getSegnalazioniAll();
    res.json({ segnalazioni });
  } catch (err) {
    console.error('[segnalazioni GET]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// POST /api/segnalazioni
segnalazioniRouter.post('/', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') {
    res.status(403).json({ messaggio: 'Accesso riservato agli utenti.' });
    return;
  }

  const { categoria, descrizione, IDMezzo } = req.body as {
    categoria?:  string;
    descrizione?: string;
    IDMezzo?:    string;
  };

  if (!categoria || !descrizione) {
    res.status(400).json({ messaggio: 'Categoria e descrizione sono obbligatorie.' });
    return;
  }

  try {
    const result = await inviaSegnalazione(userId, categoria, descrizione, IDMezzo);
    res.status(201).json(result);
  } catch (err) {
    if (err instanceof Error) {
      res.status(400).json({ messaggio: err.message });
      return;
    }
    console.error('[segnalazioni/]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});
