/**
 * Routes – GestioneCorse
 * POST   /api/corse/prenota              → UC-7 PrenotaMezzo
 * GET    /api/corse/prenotazione/attiva  → prenotazione attiva dell'utente
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  prenotaMezzo,
  getPrenotazioneAttiva,
  patenteValida,
  BookingError,
} from '../controllo/GestioneCorse';
import {
  avviaCorsa,
  getCorsaAttiva,
  mettiInPausa,
  riprendiCorsa,
  terminaCorsa,
} from '../controllo/GestioneCorseAttive';

export const corseRouter = Router();
corseRouter.use(authMiddleware);

// POST /api/corse/prenota
corseRouter.post('/prenota', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') {
    res.status(403).json({ messaggio: 'Accesso riservato agli utenti.' });
    return;
  }

  const { IDMezzo } = req.body as { IDMezzo?: string };
  if (!IDMezzo) {
    res.status(400).json({ messaggio: 'IDMezzo obbligatorio.' });
    return;
  }

  try {
    const result = await prenotaMezzo(userId, IDMezzo);
    res.status(201).json(result);
  } catch (err) {
    if (err instanceof BookingError) {
      const HTTP_STATUS: Record<string, number> = {
        METODO_PAGAMENTO_MANCANTE: 422,
        PRENOTAZIONE_GIA_ATTIVA:   409,
        MEZZO_NON_DISPONIBILE:     409,
        PATENTE_RICHIESTA:         403,
      };
      res.status(HTTP_STATUS[err.code] ?? 400).json({ codice: err.code });
      return;
    }
    console.error('[corse/prenota]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// GET /api/corse/patente-valida  → AI-1: controllo anticipato per l'avvio diretto
corseRouter.get('/patente-valida', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') { res.status(403).json({}); return; }
  try {
    const valida = await patenteValida(userId);
    res.json({ valida });
  } catch (err) {
    console.error('[corse/patente-valida]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// GET /api/corse/prenotazione/attiva
corseRouter.get('/prenotazione/attiva', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') {
    res.status(403).json({ messaggio: 'Accesso riservato agli utenti.' });
    return;
  }
  try {
    const prenotazione = await getPrenotazioneAttiva(userId);
    res.json({ prenotazione });
  } catch (err) {
    console.error('[corse/prenotazione/attiva]', err);
    res.status(500).json({ messaggio: 'Errore interno del server.' });
  }
});

// ── UC-8: corsa attiva ────────────────────────────────────────

// GET /api/corse/attiva
corseRouter.get('/attiva', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') { res.status(403).json({}); return; }
  try {
    const corsa = await getCorsaAttiva(userId);
    res.json({ corsa });
  } catch (err) {
    console.error('[corse/attiva]', err);
    res.status(500).json({ messaggio: 'Errore interno.' });
  }
});

// POST /api/corse/avvia – UC-8 step 1-8
corseRouter.post('/avvia', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') { res.status(403).json({}); return; }
  const { IDMezzo, urlDocumentazione } = req.body as { IDMezzo?: string; urlDocumentazione?: string };
  if (!IDMezzo || !urlDocumentazione) {
    res.status(400).json({ messaggio: 'IDMezzo e urlDocumentazione sono obbligatori.' });
    return;
  }
  try {
    const result = await avviaCorsa(userId, IDMezzo, urlDocumentazione);
    res.status(201).json(result);
  } catch (err) {
    if (err instanceof Error && err.message === 'MEZZO_NON_DISPONIBILE') {
      res.status(409).json({ codice: 'MEZZO_NON_DISPONIBILE' });
      return;
    }
    // AI-1: patente non valida all'avvio diretto della corsa
    if (err instanceof Error && err.message === 'PATENTE_RICHIESTA') {
      res.status(403).json({ codice: 'PATENTE_RICHIESTA' });
      return;
    }
    console.error('[corse/avvia]', err);
    res.status(500).json({ messaggio: 'Errore interno.' });
  }
});

// POST /api/corse/:id/pausa – UC-9 step 1-5
corseRouter.post('/:id/pausa', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') { res.status(403).json({}); return; }
  try {
    await mettiInPausa(userId, req.params.id);
    res.json({ messaggio: 'Corsa in pausa.' });
  } catch {
    res.status(409).json({ messaggio: 'Impossibile mettere in pausa la corsa.' });
  }
});

// POST /api/corse/:id/riprendi – UC-9 step 6-9
corseRouter.post('/:id/riprendi', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') { res.status(403).json({}); return; }
  try {
    await riprendiCorsa(userId, req.params.id);
    res.json({ messaggio: 'Corsa ripresa.' });
  } catch {
    res.status(409).json({ messaggio: 'Impossibile riprendere la corsa.' });
  }
});

// POST /api/corse/:id/termina – UC-8 step 10-18
corseRouter.post('/:id/termina', async (req: Request, res: Response): Promise<void> => {
  const userId = req.attore?.id;
  if (!userId || req.attore?.ruolo !== 'utente') { res.status(403).json({}); return; }
  const { lat, lon } = req.body as { lat?: number; lon?: number };
  const posizione = (typeof lat === 'number' && typeof lon === 'number') ? { lat, lon } : undefined;
  try {
    const riepilogo = await terminaCorsa(userId, req.params.id, posizione);
    res.json(riepilogo);
  } catch (err) {
    if (err instanceof Error && err.message === 'CORSA_NON_TROVATA') {
      res.status(404).json({ messaggio: 'Corsa non trovata.' });
      return;
    }
    console.error('[corse/termina]', err);
    res.status(500).json({ messaggio: 'Errore interno.' });
  }
});
