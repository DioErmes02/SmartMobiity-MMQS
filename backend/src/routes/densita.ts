/**
 * Routes – Densità Mezzi
 * UC-15 VerificaDensitaMezzi
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { getDensitaPerZona } from '../controllo/GestioneDensitaMezzi';

const router = Router();

function soloOperatore(req: Request, res: Response, next: () => void) {
  if (req.attore?.ruolo !== 'operatore') {
    res.status(403).json({ errore: 'Accesso riservato all\'operatore.' });
    return;
  }
  next();
}

router.get('/', authMiddleware, soloOperatore, async (_req: Request, res: Response) => {
  const zone = await getDensitaPerZona();
  res.json({ zone });
});

export default router;
