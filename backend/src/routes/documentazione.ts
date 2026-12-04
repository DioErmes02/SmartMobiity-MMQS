/**
 * Routes – Documentazione Multimediale
 * UC-17 EsaminaDocumentazioneMultimediale
 */

import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { getMezziConDocumentazione, getDocumentazioneMezzo } from '../controllo/GestioneDocumentazione';

const router = Router();

function soloOperatore(req: Request, res: Response, next: NextFunction) {
  if (req.attore?.ruolo !== 'operatore') {
    res.status(403).json({ errore: 'Accesso riservato all\'operatore.' });
    return;
  }
  next();
}

// Step 2: elenco mezzi con documentazione
router.get('/mezzi', authMiddleware, soloOperatore, async (_req: Request, res: Response) => {
  const mezzi = await getMezziConDocumentazione();
  res.json({ mezzi });
});

// Step 4: documenti di un mezzo specifico
router.get('/mezzi/:id', authMiddleware, soloOperatore, async (req: Request, res: Response) => {
  const docs = await getDocumentazioneMezzo(req.params.id);
  res.json({ docs });
});

export default router;
