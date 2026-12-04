/**
 * Routes – Avvisi / Notifiche
 * UC-4 ImpostaAvvisoDisponibilita
 */

import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  impostaAvviso,
  rimuoviAvviso,
  getAvvisiUtente,
  getZoneDesignate,
  getNotifiche,
  segnaLetta,
  segnaLetteTutte,
} from '../controllo/GestioneAvvisi';

const router = Router();

// Solo utenti autenticati
function soloUtente(req: Request, res: Response, next: NextFunction) {
  if (req.attore?.ruolo !== 'utente') { res.status(403).json({ errore: 'Accesso negato' }); return; }
  next();
}

// Zone designate disponibili (per la mappa)
router.get('/zone', authMiddleware, soloUtente, async (req: Request, res: Response) => {
  const zone = await getZoneDesignate();
  res.json({ zone });
});

// Zone a cui l'utente è iscritto
router.get('/iscrizioni', authMiddleware, soloUtente, async (req: Request, res: Response) => {
  const zone = await getAvvisiUtente(req.attore!.id);
  res.json({ zone });
});

// Iscriviti a una zona designata
router.post('/zone/:id', authMiddleware, soloUtente, async (req: Request, res: Response) => {
  try {
    await impostaAvviso(req.attore!.id, req.params.id);
    res.json({ messaggio: 'Avviso impostato.' });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '';
    if (msg === 'ZONA_NON_TROVATA') res.status(404).json({ errore: 'Zona non trovata.' });
    else res.status(500).json({ errore: 'Errore interno.' });
  }
});

// Rimuovi avviso per una zona
router.delete('/zone/:id', authMiddleware, soloUtente, async (req: Request, res: Response) => {
  await rimuoviAvviso(req.attore!.id, req.params.id);
  res.json({ messaggio: 'Avviso rimosso.' });
});

// Notifiche dell'utente
router.get('/notifiche', authMiddleware, soloUtente, async (req: Request, res: Response) => {
  const notifiche = await getNotifiche(req.attore!.id);
  res.json({ notifiche });
});

// Segna tutte le notifiche come lette (DEVE precedere la rotta con :id)
router.patch('/notifiche/leggi-tutte', authMiddleware, soloUtente, async (req: Request, res: Response) => {
  await segnaLetteTutte(req.attore!.id);
  res.json({ messaggio: 'Tutte le notifiche segnate come lette.' });
});

// Segna una notifica come letta
router.patch('/notifiche/:id/letta', authMiddleware, soloUtente, async (req: Request, res: Response) => {
  await segnaLetta(req.params.id, req.attore!.id);
  res.json({ messaggio: 'Notifica segnata come letta.' });
});

export default router;
